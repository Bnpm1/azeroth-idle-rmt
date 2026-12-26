import {expect,it,vi} from 'vitest'
import request from 'supertest'
import {randomUUID} from 'node:crypto'
import {api} from '../server/api'
import {openDB} from '../server/db'
import {seed} from '../server/seed'
import {b,initial,type Item} from '../server/combat'
import {legends,xpPerKill,xpRequired} from '../server/rules'
import {reconcile} from '../server/reconcile'
import {burned,simulate} from '../scripts/population'
import {accepted,balanced} from '../scripts/targets'

it('valida a configuração e os KPIs de 30 dias sem reajuste',()=>{
  expect(b.offlineHours).toEqual({free:6,vip:24})
  expect(b.economy.rake).toBe(.12)
  expect(b.levelCap).toBe(80)
  expect(b.upgradeGold).toHaveLength(15)
  expect(b.upgradeChance).toHaveLength(15)
  b.upgradeGold.forEach((cost,i)=>{
    expect(Number.isSafeInteger(cost)&&cost>(b.upgradeGold[i-1]??0)).toBe(true)
    expect(b.upgradeChance[i]).toBeGreaterThan(0)
    expect(b.upgradeChance[i]).toBeLessThanOrEqual(b.upgradeChance[i-1]??1)
  })
  for(let i=1;i<80;i++)expect(xpRequired(i+1)).toBeGreaterThan(xpRequired(i))
  for(const rate of [b.auctionFee,b.economy.vipFee,b.progression.fatigue,b.progression.repairShare,b.dropRate]){
    expect(rate>0&&rate<1).toBe(true)
  }
  expect(b.progression.softPity).toBeLessThan(b.pity)
  expect(Number.isInteger(b.progression.legendEvery)&&b.progression.legendEvery>0).toBe(true)
  const {groups,metrics,days}=simulate()
  expect(groups.map(g=>g.n)).toEqual([210,60,30])
  expect(days).toHaveLength(30)
  expect(days.some(d=>d.raids&&d.lots&&d.boes&&d.fees&&d.rake&&d.missions)).toBe(true)
  for(const period of [days,days.slice(14)]){
    const total=period.reduce((sum,d)=>sum+burned(d),0)
    for(const key of ['upgrade','repair','craft'] as const){
      const share=period.reduce((sum,d)=>sum+d[key],0)/total
      expect(share).toBeGreaterThanOrEqual(.25)
      expect(share).toBeLessThanOrEqual(.40)
    }
  }
  expect(accepted(metrics),JSON.stringify(metrics)).toBe(true)
},60000)

it('rejeita concentração mesmo se a queima total permanecer igual',()=>{
  expect(balanced({repair:34,upgrade:33,craft:32,fees:1})).toBe(true)
  expect(balanced({repair:95,upgrade:1,craft:3,fees:1})).toBe(false)
  expect(balanced({repair:39,upgrade:20,craft:40,fees:1})).toBe(false)
  expect(balanced({repair:0,upgrade:0,craft:0,fees:0})).toBe(false)
})

it('exige instância, encantamento e GearScore e garante a proteção no limite',()=>{
  const s=initial(0)
  s.level=60
  const score=s.level*b.progression.endGear
  expect(xpPerKill(s,score,1)).toBe(0)
  s.instanceWins++
  expect(xpPerKill(s,score,1)).toBe(0)
  s.enchanted=true
  expect(xpPerKill(s,score-1,1)).toBe(0)
  expect(xpPerKill(s,score,1)).toBeGreaterThan(0)
  const drop=vi.fn()
  s.pity=b.pity-1
  legends(s,59,b.progression.legendEvery,drop)
  legends(s,60,b.progression.legendEvery-1,drop)
  expect(drop).not.toHaveBeenCalled()
  legends(s,60,1,drop)
  expect(drop).toHaveBeenCalledTimes(1)
  expect(s.pity).toBe(0)
})

it('negocia um drop real via HTTP, ativa os benefícios e concilia a custódia e o rake',async()=>{
  const db=openDB()
  let now=1750000000000
  vi.spyOn(Date,'now').mockImplementation(()=>now)
  seed(db)
  const server=api(db,randomUUID())
  const http=request(server)
  const post=async(path:string,body:object,token='')=>
    (await http.post('/api/'+path).set('Authorization',token).send(body).expect(200)).body
  const get=async(path:string,token:string)=>
    (await http.get('/api/'+path).set('Authorization',token).expect(200)).body
  try{
    const admin='Bearer '+(await post('login',{email:'admin@azeroth.local',password:'Admin123!'})).token
    const buyer='Bearer '+(await post('login',{email:'demo@azeroth.local',password:'Demo123!'})).token
    const seller='Bearer '+(await post('register',{email:'seller@example.org',password:randomUUID()})).token
    await post('create',{race:0,class:0,spec:0,name:'Aris'},seller)
    let rng=1234
    vi.spyOn(Math,'random').mockImplementation(()=>((rng=(Math.imul(rng,1664525)+1013904223)>>>0)/4294967296))
    let item:Item|undefined
    for(let n=0;n<8&&!item;n++){
      now+=6*3600000
      const state=await get('state',seller)
      expect(state.progress.changes[0].kills).toBeGreaterThan(0)
      item=state.inventory.find((i:Item)=>i.data.rarity===4&&i.binding==='BoE'&&!i.bound)
      if(!item&&state.inventory.length===100){
        const more=await get('state?after='+state.inventory.at(-1).id,seller)
        item=more.inventory.find((i:Item)=>i.data.rarity===4&&i.binding==='BoE'&&!i.bound)
      }
    }
    if(!item)throw Error('Sem épico BoE')
    const act=(token:string,action:string,fields:object)=>post('economy',{action,key:randomUUID(),...fields},token)
    const {id}=await act(seller,'list',{item:item.id,version:item.version,currency:'credits',price:100,buyout:100})
    const offer=(await get('economy',buyer)).offers.find((o:{id:number})=>o.id===id)
    await act(buyer,'buy',{id,version:offer.version})
    const view=await get('economy',seller)
    expect(view.holds[0]).toMatchObject({amount:88})
    expect(view.sales[0]).toMatchObject({fee:12,price:100})
    expect((await get('state',buyer)).inventory).toContainEqual(expect.objectContaining({id:item.id}))
    await post('admin/simulate',{account:view.user,pack:2,key:randomUUID()},admin)
    await act(seller,'vip',{version:0})
    await act(seller,'premium',{season:view.pass.season})
    expect((await get('state',seller)).vip).toBe(true)
    expect((await get('economy',seller)).pass.premium).toBe(1)
    await http.get('/api/admin').set('Authorization',seller).expect(403)
    expect(await get('admin',admin)).toMatchObject({volume:100,rake:12})
    expect(reconcile(db).problems).toEqual([])
  }finally{server.shutdown();db.close();vi.restoreAllMocks()}
},15000)
