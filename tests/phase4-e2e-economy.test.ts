import {expect,it,vi} from 'vitest'
import request from 'supertest'
import {randomUUID} from 'node:crypto'
import {api} from '../server/api'
import {openDB} from '../server/db'
import {seed} from '../server/seed'
import type {Hero} from '../server/combat'
import {reconcile} from '../server/reconcile'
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
    now+=600000
    const initial=await get('state',seller)
    expect(initial.progress.kills).toBeGreaterThan(0)
    await post('supply',{kind:'orbs',tier:0,quantity:20,key:randomUUID()},seller)
    now+=6*3600000
    const item=(await get('state',seller)).heroes.find((i:Hero)=>!i.locked)
    expect(item.data.rarity).toBeLessThan(3)
    const act=(token:string,action:string,fields:object)=>post('economy',{action,key:randomUUID(),...fields},token)
    const {id}=await act(seller,'list',{item:item.id,version:item.version,currency:'credits',price:100,buyout:100})
    const offer=(await get('economy',buyer)).offers.find((o:{id:number})=>o.id===id)
    await act(buyer,'buy',{id,version:offer.version})
    const view=await get('economy',seller)
    expect(view.holds[0]).toMatchObject({amount:88})
    expect(view.sales[0]).toMatchObject({fee:12,price:100})
    expect((await get('state',buyer)).heroes).toContainEqual(expect.objectContaining({id:item.id}))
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
