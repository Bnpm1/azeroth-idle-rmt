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
  expect(state.sales[0]).toMatchObject({id:item.id,name:item.data!.name,price:item.buyout})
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

it('contabiliza progresso e consumo offline uma vez',()=>{
  vi.spyOn(Date,'now').mockReturnValue(Date.now()+86400000)
  const {progress,state}=play(db,2,{type:'state'})
  expect(progress.seconds).toBe(b.offlineHours.free*3600)
  expect(progress.gainedXP).toBeGreaterThan(0)
  expect(state.zoneKills[state.zone]).toBe(state.kills)
  expect(progress.attempts+state.orbs[0]).toBe(b.startingOrbs)
  expect(play(db,2,{type:'tick'}).progress.seconds).toBe(0)
})
