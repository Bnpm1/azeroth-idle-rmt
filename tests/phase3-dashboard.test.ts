import {afterEach,beforeEach,expect,it,vi} from 'vitest'
import request from 'supertest'
import {randomUUID} from 'node:crypto'
import {api} from '../server/api'
import {openDB,type DB} from '../server/db'
import {seed} from '../server/seed'
import {reconcile} from '../server/reconcile'
import {b} from '../server/combat'
import {play} from '../server/game'
import {offers} from '../server/auctions'
import {economy,type Economy} from '../server/economy'

let db:DB
beforeEach(()=>{
  vi.stubEnv('NODE_ENV','development')
  db=openDB()
  seed(db)
})
afterEach(()=>{db.close();vi.unstubAllEnvs();vi.restoreAllMocks()})

it('mantém as contas, os dois mercados e a custódia conciliados após reinício',async()=>{
  seed(db)
  expect(db.prepare('SELECT role FROM users ORDER BY id').pluck().all()).toEqual(['ADMIN','USER'])
  const list=offers(db)
  expect(list.length).toBe(b.demo.offers.length+1)
  expect(list.some(o=>o.currency==='gold')).toBe(true)
  const item=list.find(o=>o.currency==='credits'&&!o.lot)!
  await economy(db,2,{action:'buy',id:item.id,version:item.version,key:randomUUID()})
  seed(db)
  expect(offers(db).length).toBe(list.length-1)
  const state=await economy(db,1,{action:'view'}) as Economy
  expect(state.sales[0]).toMatchObject({id:item.id,name:item.data.name,price:item.buyout})
  expect(state.holds[0].amount).toBe(item.buyout!-state.sales[0].fee)
  expect(reconcile(db).problems).toEqual([])
})

it('restringe o painel, simula apenas na própria conta demo e impede crédito repetido',async()=>{
  const server=api(db,randomUUID())
  const http=request(server)
  async function login(email:string,password:string){
    const r=await http.post('/api/login').send({email,password}).expect(200)
    return 'Bearer '+r.body.token
  }
  try{
    const player=await login('demo@azeroth.local','Demo123!')
    const admin=await login('admin@azeroth.local','Admin123!')
    await http.post('/api/admin/events').set('Authorization',player).send({xp:2,drops:2}).expect(403)
    await http.post('/api/admin/events').set('Authorization',admin).send({xp:2,drops:1}).expect(200)
    expect(play(db,2,{type:'tick'})).toMatchObject({admin:false,events:{xp:2,drops:1}})
    const body={account:1,pack:0,key:randomUUID()}
    for(let n=0;n<2;n++)await http.post('/api/demo/simulate').set('Authorization',player).send(body).expect(200)
    expect(play(db,2,{type:'tick'}).wallet.credits).toBe(b.demo.wallet.credits+b.economy.packs[0].credits)
    expect(play(db,1,{type:'tick'}).wallet.credits).toBe(b.demo.wallet.credits)
    vi.stubEnv('NODE_ENV','production')
    await http.post('/api/demo/simulate').set('Authorization',player).send({...body,key:randomUUID()}).expect(409)
    expect(()=>seed(db)).toThrow()
    expect(reconcile(db).ok).toBe(true)
  }finally{server.shutdown()}
})

it('limita o histórico transmitido e contabiliza o progresso por zona e os itens',()=>{
  const now=Date.now()
  vi.spyOn(Date,'now').mockReturnValue(now+86400000)
  const {progress,heroes}=play(db,2,{type:'state'})
  if(!('changes' in progress))throw Error('Relatório ausente')
  expect(progress.seconds).toBe(b.offlineHours.free*3600)
  expect(progress.changes[0].gainedXP).toBeGreaterThan(0)
  expect(progress.hits.length).toBeLessThanOrEqual(10)
  expect(progress.loot.reduce((sum,[,n])=>sum+n,0)).toBe(progress.drops)
  const s=heroes[0].state
  expect(s.zoneKills[s.zone]).toBe(s.kills)
  expect(play(db,2,{type:'tick'}).progress.seconds).toBe(0)
})

it('aplica o teto de chaves ao loop e transmite a vida do chefe por segundo',()=>{
  db.exec("UPDATE heroes SET state=json_set(state,'$.level',80,'$.hp',1200) WHERE user=2")
  const cmd={type:'instance',team:[2],instance:0,loop:true}
  expect(()=>play(db,2,cmd)).toThrow()
  db.prepare('INSERT INTO vip(user,expires_ms) VALUES(2,?)').run(Date.now()+86400000)
  const fight=play(db,2,cmd).result
  if(!fight||!('runs' in fight))throw Error('Encontro ausente')
  expect(fight.runs).toBe(b.vipDailyKeys)
  expect(fight.timeline.at(-1)).toBe(0)
  expect(()=>play(db,2,cmd)).toThrow(/Chaves/)
})
