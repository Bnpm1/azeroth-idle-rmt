import {afterEach,beforeEach,it,expect,vi} from 'vitest'
import request from 'supertest'
import jwt from 'jsonwebtoken'
import {randomUUID} from 'node:crypto'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {openDB,type DB} from '../server/db'
import {reconcile} from '../server/reconcile'
import {api} from '../server/api'
import {play} from '../server/game'
import {economy} from '../server/economy'
import {gear,initial,attributes,b,strike} from '../server/combat'
import {World} from '../server/world'
import {Quotas} from '../server/operations'
import {move} from '../server/ledger'

let db:DB
beforeEach(()=>{
  db=openDB()
  for(let id=1;id<=2;id++){
    db.prepare("INSERT INTO users(email,hash,last_ms) VALUES(?,'seed',?)").run('account'+id,Date.now())
    db.prepare('INSERT INTO wallets(user) VALUES(?)').run(id)
    play(db,id,{type:'create',name:'Eli',race:0,class:0,spec:1})
  }
})
afterEach(()=>{db.close();vi.unstubAllEnvs();vi.restoreAllMocks()})

it('verifica prontidão e protege as métricas com o papel atual do banco',async()=>{
  const http=request(api(db,'test'))
  const auth='Bearer '+jwt.sign({sub:'1',role:'ADMIN'},'test')
  await http.get('/healthz').expect(200)
  await http.get('/readyz').expect(200)
  await http.get('/api/metrics').expect(401)
  await http.get('/api/metrics').set('Authorization',auth).expect(403)
  db.exec("UPDATE users SET role='ADMIN' WHERE id=1")
  const r=await http.get('/api/metrics').set('Authorization',auth).expect(200)
  expect(r.body.rejected).toBe(2)
  expect(r.text).not.toContain('account1')
  expect(r.headers['x-powered-by']).toBeUndefined()
  expect(r.headers['cache-control']).toBe('no-store')
})
it('valida a origem e limita requisições sem retornar pilhas de erro',async()=>{
  vi.stubEnv('PUBLIC_URL','https://example.org')
  const http=request(api(db,'test'))
  await http.get('/api/catalog').set('Origin','https://example.org').expect(200)
  await http.get('/api/catalog').set('Origin','https://other.example').expect(403)
  const r=await http.post('/api/login').type('json').send('{').expect(400)
  expect(r.body).toEqual({error:'Corpo inválido ou grande demais'})
  const limiter=new Quotas()
  limiter.take('local',1)
  expect(()=>limiter.take('local',1)).toThrow()
  expect(()=>limiter.take('other',1)).not.toThrow()
})

it('mantém o dano de curadores em grupo separado do ajuste solo',()=>{
  const hero={id:1,user:1,name:'Eli',race:0,class:4,spec:0,state:initial(0)}
  const fighter=()=>({s:initial(0),a:attributes(hero,[])})
  vi.spyOn(Math,'random').mockReturnValue(.99)
  const solo=strike(fighter(),fighter(),1,true)
  const raid=strike(fighter(),fighter(),1,false)
  expect(solo/raid).toBeCloseTo(b.soloHealerDamage/b.healerDamage)
})
it('concilia ganhos, reservas, lances e vendas e detecta divergências',async()=>{
  db.exec('UPDATE users SET last_ms=last_ms-600000')
  play(db,1,{type:'state'})
  play(db,2,{type:'state'})
  const item=new World(db,1,Date.now()).add(gear(10,2))
  const send=(user:number,action:string,data:object)=>economy(db,user,{action,key:randomUUID(),...data})
  const listed=await send(1,'list',{item,version:0,currency:'gold',price:1,buyout:2})
  if(!('id' in listed)) throw Error()
  await send(2,'bid',{id:listed.id,version:0,amount:1})
  expect(reconcile(db).ok).toBe(true)
  await send(2,'buy',{id:listed.id,version:1})
  db.transaction(()=>move(db,1,{credits:600},'adjustment','example')).immediate()
  await send(1,'withdraw',{amount:500,pix:'a@example.org'})
  expect(reconcile(db).problems).toEqual([])
  db.exec('UPDATE wallets SET escrow=0 WHERE user=1')
  expect(reconcile(db).problems.map(x=>x.kind)).toEqual(['ledger','reserve'])
})
it('restaura uma cópia independente e preserva a carteira e o histórico',async()=>{
  const dir=mkdtempSync(join(tmpdir(),'recovery-'))
  const file=join(dir,'copy.sqlite')
  try{
    await db.backup(file)
    const copy=openDB(file)
    try{
      expect(reconcile(copy)).toEqual(reconcile(db))
      expect(play(copy,1,{type:'state'}).heroes[0].name).toBe('Eli')
      expect(()=>copy.exec('DELETE FROM transaction_logs')).toThrow()
    }finally{copy.close()}
  }finally{rmSync(dir,{recursive:true})}
})
