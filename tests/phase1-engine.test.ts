import {initialHero,score,c} from '../server/combat'
import {afterEach,beforeEach,expect,it,vi} from 'vitest'
import request from 'supertest'
import {once} from 'node:events'
import {WebSocket} from 'ws'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {api} from '../server/api'
import {openDB,type DB} from '../server/db'
import {play} from '../server/game'
import {randomUUID} from 'node:crypto'
let db:DB
beforeEach(()=>{
  db=openDB()
  db.prepare("INSERT INTO users(email,hash,last_ms) VALUES('test','test',?)").run(Date.now())
  db.exec('INSERT INTO wallets(user) VALUES(1)')
})
afterEach(()=>db.close())

it('persiste em WAL e desfaz toda a cobrança quando falha a auditoria',()=>{
  const dir=mkdtempSync(join(tmpdir(),'idle-'))
  const disk=openDB(join(dir,'game.sqlite'))
  try {
    expect(disk.pragma('journal_mode',{simple:true})).toBe('wal')
    expect(disk.pragma('foreign_keys',{simple:true})).toBe(1)
  } finally {disk.close();rmSync(dir,{recursive:true})}
  const before=play(db,1,{type:'state'}).state.potions
  db.exec(`UPDATE wallets SET gold=500;
    CREATE TRIGGER deny BEFORE INSERT ON transaction_logs BEGIN SELECT RAISE(ABORT,'denied'); END`)
  expect(()=>play(db,1,{type:'supply',kind:'potions',tier:0,quantity:3,key:randomUUID()})).toThrow('denied')
  const after=play(db,1,{type:'state'})
  expect(after.wallet.gold).toBe(500)
  expect(after.state.potions).toEqual(before)
})

it('autentica REST e WebSocket e envia tick real',async()=>{
  vi.restoreAllMocks()
  const server=api(db,'local-test-secret')
  server.listen(0,'127.0.0.1')
  await once(server,'listening')
  const address=server.address()
  if(!address||typeof address==='string') throw Error()
  const http=request(server)
  const socket=new WebSocket('ws://127.0.0.1:'+address.port+'/ws')
  try {
    await once(socket,'open')
    await http.get('/api/state').expect(401)
    const creds={email:'demo@example.org',password:'abcdefgh',role:'ADMIN'}
    const reg=await http.post('/api/register').send(creds).expect(200)
    expect(reg.body.wallet.gold).toBe(0)
    const login=await http.post('/api/login').send(creds).expect(200)
    const token=login.body.token
    await http.post('/api/create').set('Authorization','Bearer '+token)
      .send({name:'Ari',race:0,class:0,spec:0,level:80}).expect(400)
    const next=async()=>JSON.parse(String((await once(socket,'message'))[0]))
    socket.send(JSON.stringify({type:'auth',token,timestamp:0}))
    expect((await next()).state.level).toBe(1)
    expect((await next()).type).toBe('tick')
  } finally {
    socket.terminate()
    server.shutdown()
  }
})

it('registra apenas a escolha inicial autorizada e mantém o herói protegido no login',async()=>{
  const server=api(db,randomUUID())
  const http=request(server)
  const creds={email:'start@example.org',password:randomUUID()}
  try{
    await http.post('/api/register').send({...creds,starterId:90}).expect(400)
    const {body}=await http.post('/api/register').send({...creds,starterId:42,shiny:true,score:10,p:5}).expect(200)
    expect(body.heroes).toHaveLength(1)
    const [hero]=body.heroes
    expect(hero).toMatchObject({position:0,locked:1,data:{species:42,shiny:false,p:2,recruit:true}})
    expect(body.state.auto).toBe(true)
    expect(()=>play(db,hero.user,{type:'lock',id:hero.id,version:hero.version,locked:false})).toThrow()
    const login=await http.post('/api/login').send({...creds,starterId:43}).expect(200)
    expect(login.body.heroes.map((h:{id:number})=>h.id)).toEqual([hero.id])
    expect(login.body.heroes[0].data.species).toBe(42)
  }finally{server.shutdown()}
},20000)

it('migra seis posições para cinco sem perder a coleção nem deixar o único sobrevivente na reserva',()=>{
  const dir=mkdtempSync(join(tmpdir(),'team-limit-'))
  const path=join(dir,'old.sqlite')
  const old=openDB(path)
  try{
    old.exec(`DROP TRIGGER team_update; DROP TRIGGER team_insert;
      PRAGMA ignore_check_constraints=ON;
      INSERT INTO users(email,hash,last_ms) VALUES('one','hash',0),('two','hash',0);`)
    for(let slot=0;slot<6;slot++)for(const user of [1,2]){
      old.prepare('INSERT INTO heroes(user,data,hp,position) VALUES(?,?,?,?)')
        .run(user,JSON.stringify({species:slot}),user===1||slot===5?100:0,slot)
    }
    old.close()
    const migrated=openDB(path)
    try{
      const team=migrated.prepare("SELECT json_extract(data,'$.species') FROM heroes WHERE user=? AND position IS NOT NULL ORDER BY position").pluck()
      expect(team.all(1)).toEqual([0,1,2,3,4])
      expect(team.all(2)).toEqual([0,1,2,3,5])
      expect(migrated.prepare('SELECT count(*) FROM heroes WHERE position IS NULL').pluck().get()).toBe(2)
      expect(()=>migrated.exec('UPDATE heroes SET position=5 WHERE position IS NULL')).toThrow()
    }finally{migrated.close()}
  }finally{
    if(old.open)old.close()
    rmSync(dir,{recursive:true,force:true})
  }
})

it('sorteia os pilares dentro da faixa inicial e calcula a nota real',()=>{
  const values=new Set<number>()
  for(const id of c.starterChoices)for(let i=0;i<16;i++){
    const h=initialHero(id,n=>i%n)
    expect(h).toMatchObject({rarity:2,p:2,shiny:false,score:(220+i)/100})
    expect(score(h)).toBe(h.score)
    expect(h.ivs).toHaveLength(4)
    expect(h.ivs.every(v=>v>=0&&v<=31)).toBe(true)
    values.add(h.purity)
  }
  expect(values.size).toBeGreaterThan(1)
})
