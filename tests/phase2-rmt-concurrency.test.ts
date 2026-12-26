import request from 'supertest'
import jwt from 'jsonwebtoken'
import {api} from '../server/api'
import {play} from '../server/game'
import {notification,pix} from '../server/pix'
import {it,expect,afterEach,beforeEach,vi} from 'vitest'
import {Worker} from 'node:worker_threads'
import {once} from 'node:events'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {randomUUID,createHmac} from 'node:crypto'
import {openDB,type DB} from '../server/db'
import {move,wallet,seasonAt,policy} from '../server/ledger'
import {World} from '../server/world'
import {gear} from '../server/combat'
import {economy} from '../server/economy'
import {expire,offers} from '../server/services/auction-house'
import {reconcile} from '../server/reconcile'
import {newOrder,webhook} from '../server/payments'
import {admin} from '../server/admin'

let db:DB,dir:string
const send=(user:number,action:string,x:object={})=>economy(db,user,{action,...x,key:randomUUID()})
beforeEach(()=>{
  dir=mkdtempSync(join(tmpdir(),'rmt-'))
  db=openDB(join(dir,'db.sqlite'))
  db.transaction(()=>{
    for(const user of [1,2,3]){
      db.prepare('INSERT INTO users(email,hash,last_ms,role) VALUES(?,?,?,?)').run('user'+user,'x',Date.now(),user===3?'ADMIN':'USER')
      db.prepare('INSERT INTO wallets(user) VALUES(?)').run(user)
      move(db,user,{credits:user===2?2000:0,gold:10000,gems:2000},'fixture',user)
    }
  }).immediate()
})
afterEach(()=>{
  vi.restoreAllMocks();vi.unstubAllEnvs();vi.unstubAllGlobals()
  db.close()
  rmSync(dir,{recursive:true})
})

async function compete(command:{action:'buy',id:number,version:number}|{action:'withdraw',amount:number,pix:string}){
  const shared=new SharedArrayBuffer(4)
  const workers=Array.from({length:20},()=>new Worker(`
    const {workerData:{file,shared,command},parentPort}=require('node:worker_threads')
    const {require:load}=require('tsx/cjs/api')
    const loadModule=name=>load('./server/'+name+'.ts',process.cwd()+'/worker.cjs')
    const db=loadModule('db').openDB(file)
    const {economy}=loadModule('economy')
    parentPort.postMessage('ready')
    Atomics.wait(new Int32Array(shared),0,0,20000)
    economy(db,2,{...command,key:require('node:crypto').randomUUID()})
      .then(()=>parentPort.postMessage('ok'),e=>parentPort.postMessage(e.message))
      .finally(()=>db.close())
  `,{eval:true,workerData:{shared,file:db.name,command}}))
  try{
    await Promise.all(workers.map(w=>once(w,'message')))
    const result=Promise.all(workers.map(w=>once(w,'message')))
    Atomics.store(new Int32Array(shared),0,1)
    Atomics.notify(new Int32Array(shared),0)
    const responses=(await result).flat()
    expect(responses.filter(x=>x==='ok')).toHaveLength(1)
    const rejection=command.action==='buy'?'Oferta alterada ou encerrada. Atualize a lista.':'Saldo insuficiente ou acima do limite'
    expect(responses.filter(x=>x===rejection)).toHaveLength(19)
  }finally{await Promise.all(workers.map(w=>w.terminate()))}
  expect(reconcile(db).problems).toEqual([])
  expect(db.prepare('SELECT count(*) FROM wallets WHERE min(gold,gems,heldGold,credits,escrow)<0').pluck().get()).toBe(0)
}

it('20 compras concorrentes e 20 saques preservam a propriedade e o lastro',async()=>{
  const item=new World(db,1,Date.now()).add(gear(80,5,0,0))
  await send(1,'list',{item,version:0,currency:'credits',price:1000,buyout:1000})
  await compete({action:'buy',id:offers(db)[0].id,version:0})
  expect(db.prepare('SELECT user FROM inventory WHERE id=?').all(item)).toEqual([{user:2}])
  expect(wallet(db,1)).toMatchObject({credits:0,escrow:880})
  await compete({action:'withdraw',amount:1000,pix:'abc@example.org'})
  expect(db.prepare('SELECT amount,cents,fee FROM withdrawals').all()).toEqual([{amount:1000,cents:950,fee:50}])
  expect(wallet(db,2)).toMatchObject({credits:0,escrow:1000})
  const totals=reconcile(db).totals
  expect(totals.credits+totals.escrow+(admin(db,3,'metrics',{},true) as {rake:number}).rake).toBe(2000)
  await expect(send(1,'withdraw',{amount:880,pix:'abc@example.org'})).rejects.toThrow('Saldo')
  const release=Number(db.prepare('SELECT until FROM holds').pluck().get())
  vi.spyOn(Date,'now').mockReturnValue(release-1)
  expire(db)
  expect(wallet(db,1).credits).toBe(0)
  vi.mocked(Date.now).mockReturnValue(release)
  expire(db);expire(db)
  expect(wallet(db,1)).toMatchObject({credits:880,escrow:0})
  expect(reconcile(db).ok).toBe(true)
},60000)

it('reserva e entrega exatamente um lote fechado',async()=>{
  await send(1,'lot',{lot:10000,price:500})
  await expect(send(1,'lot',{lot:10000,price:500})).rejects.toThrow()
  const id=offers(db)[0].id
  await compete({action:'buy',id,version:0})
  expect(wallet(db,1)).toMatchObject({gold:0,heldGold:0})
  expect(wallet(db,2).gold).toBe(20000)
  expect(reconcile(db).totals.gold).toBe(30000)
},60000)

it('cinco notificações HMAC idênticas geram um depósito',()=>{
  const {id}=db.transaction(()=>newOrder(db,1,0)).immediate()
  db.prepare("UPDATE payments SET session='cs_test',state='open' WHERE id=?").run(id)
  const g={key:'sk_test_local',webhook:randomUUID(),origin:'http://localhost'}
  const raw=Buffer.from(JSON.stringify({id:'evt',type:'checkout.session.completed',livemode:false,data:{object:{
    id:'cs_test',client_reference_id:id,metadata:{order:id},mode:'payment',payment_status:'paid',payment_intent:'pi',
    currency:'brl',amount_total:policy.packs[0].cents}}}))
  const t=Math.floor(Date.now()/1000)
  const header='t='+t+',v1='+createHmac('sha256',g.webhook).update(t+'.').update(raw).digest('hex')
  for(let i=0;i<5;i++)webhook(db,g,raw,header)
  expect(wallet(db,1).credits).toBe(policy.packs[0].credits)
  expect(db.prepare('SELECT count(*) FROM processed_webhooks').pluck().get()).toBe(1)
  expect(reconcile(db).ok).toBe(true)
})

it('valida raridade, faixa, taxa VIP, Elite e cupom único',async()=>{
  const item=new World(db,1,Date.now()).add(gear(10,2))
  await expect(send(1,'list',{item,version:0,currency:'credits',price:100})).rejects.toThrow()
  await send(1,'vip',{version:0})
  await send(1,'list',{item,version:0,currency:'gold',price:100,buyout:100})
  await send(2,'buy',{id:offers(db)[0].id,version:0})
  expect(wallet(db,1).gold).toBe(10092)
  const season=seasonAt(Date.now())
  await send(1,'elite',{season})
  await expect(send(1,'elite',{season})).rejects.toThrow()
  await send(1,'claim',{season,tier:0,premium:true})
  const view=await send(1,'view')
  expect(view).toMatchObject({perks:{pet:true},pass:{premium:2,xp:15*policy.pointsPerTier}})
  admin(db,3,'coupon',{code:'gift',gems:30},false)
  await send(1,'redeem',{code:'gift'})
  await expect(send(1,'redeem',{code:'gift'})).rejects.toThrow()
  expect(reconcile(db).ok).toBe(true)
})

it('protege administração, desativa simulação em produção e revoga token após banimento',async()=>{
  const secret=randomUUID()
  const server=api(db,secret)
  const http=request(server)
  const token=(id:number)=>'Bearer '+jwt.sign({sub:String(id),role:'ADMIN'},secret)
  const body={account:1,pack:2,key:randomUUID()}
  try{
    await http.get('/api/admin/metrics').set('Authorization',token(1)).expect(403)
    await http.get('/api/admin/metrics').set('Authorization',token(3)).expect(200)
    for(let i=0;i<2;i++)await http.post('/api/admin/simulate').set('Authorization',token(3)).send(body).expect(200)
    expect(wallet(db,1).gems).toBe(2000+policy.packs[2].gems)
    vi.stubEnv('NODE_ENV','production')
    await http.post('/api/admin/simulate').set('Authorization',token(3)).send(body).expect(409)
    await http.post('/api/admin/ban').set('Authorization',token(3)).send({account:1,banned:true}).expect(200)
    await http.get('/api/economy').set('Authorization',token(1)).expect(401)
    expect(reconcile(db).ok).toBe(true)
  }finally{server.shutdown()}
})

it.each(['mp','asaas'])('confirma Pix %s na API antes de creditar e rejeita reenvios inválidos',async provider=>{
  const secret=randomUUID()
  for(const key of ['MP_TOKEN','MP_WEBHOOK_SECRET','ASAAS_KEY','ASAAS_WEBHOOK_TOKEN','ASAAS_CUSTOMER_1'])vi.stubEnv(key,secret)
  const mp=provider==='mp'
  const fake=vi.fn().mockResolvedValueOnce(Response.json(mp?
    {id:123,point_of_interaction:{transaction_data:{ticket_url:'https://example.org'}}}:
    {id:'pay_test',invoiceUrl:'https://example.org'}))
  vi.stubGlobal('fetch',fake)
  const {id}=await pix(db,1,{pack:0,key:randomUUID(),provider})
  const timestamp=String(Date.now())
  const manifest='id:123;request-id:req;ts:'+timestamp+';'
  const sig=createHmac('sha256',secret).update(manifest).digest('hex')
  const headers:Record<string,string>={'x-request-id':'req','x-signature':'ts='+timestamp+',v1='+sig,'asaas-access-token':secret}
  const body={payment:{id:'pay_test'}}
  await expect(notification(db,provider,body,'123',()=> 'invalid')).rejects.toThrow()
  for(let i=0;i<3;i++){
    const value=i===0?1:policy.packs[0].cents/100
    fake.mockResolvedValueOnce(Response.json(mp?
      {status:'approved',currency_id:'BRL',payment_method_id:'pix',external_reference:id,transaction_amount:value}:
      {status:'RECEIVED',billingType:'PIX',externalReference:id,value}))
    const result=notification(db,provider,body,'123',key=>headers[key])
    if(!i)await expect(result).rejects.toThrow()
    else await result
  }
  expect(wallet(db,1).credits).toBe(policy.packs[0].credits)
  expect(reconcile(db).ok).toBe(true)
})

it('embala, transfere e consome uma poção uma única vez',async()=>{
  for(const user of [1,2])play(db,user,{type:'create',name:'Hero',race:0,class:0,spec:0})
  db.exec('UPDATE professions SET herbs=100 WHERE hero=1')
  const initialGold=wallet(db,1).gold
  await send(1,'use',{resource:'potion',hero:1})
  expect(wallet(db,1).gold).toBe(initialGold-policy.craft)
  const item=new World(db,1,Date.now()).items()[0].id
  await send(1,'list',{currency:'gold',price:100,buyout:100,item,version:0})
  await expect(send(1,'use',{resource:'potion',hero:1,item,version:1})).rejects.toThrow()
  await send(2,'buy',{id:offers(db)[0].id,version:0})
  const consume={resource:'potion',hero:2,item,version:2}
  await send(2,'use',consume)
  await expect(send(2,'use',consume)).rejects.toThrow()
  expect(new World(db,2,Date.now()).heroes[0].state.buff).toBeGreaterThan(0)
  expect(reconcile(db).ok).toBe(true)
})

it('concede XP por meta uma vez e reinicia as três diárias sem apagar as cinco semanais',async()=>{
  const start=7*86400000*3000+3600000
  vi.spyOn(Date,'now').mockReturnValue(start)
  db.prepare('UPDATE users SET last_ms=?').run(start)
  play(db,1,{type:'create',name:'Hero',race:0,class:0,spec:0})
  vi.mocked(Date.now).mockReturnValue(start+3600000)
  const kills=play(db,1,{type:'state'}).heroes[0].state.kills
  expect(kills).toBeGreaterThanOrEqual(500)
  const xp=kills*policy.killPoints+[...policy.daily,...policy.weekly].filter(n=>kills>=n).length*policy.missionXP
  expect(await send(1,'view')).toMatchObject({pass:{xp},missions:[{count:kills,targets:policy.daily},{count:kills,targets:policy.weekly}]})
  play(db,1,{type:'state'})
  vi.mocked(Date.now).mockReturnValue(start+86400000)
  expect(await send(1,'view')).toMatchObject({pass:{xp},missions:[{count:0},{count:kills}]})
})
