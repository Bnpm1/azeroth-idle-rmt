import {afterEach,beforeEach,expect,it,vi} from 'vitest'
import {randomUUID,createHmac} from 'node:crypto'
import {once} from 'node:events'
import {WebSocket} from 'ws'
import request from 'supertest'
import {openDB,type DB} from '../server/db'
import {api} from '../server/api'
import {addHero,roster} from '../server/world'
import {play} from '../server/game'
import {economy} from '../server/economy'
import {expire,offers} from '../server/auctions'
import {soul} from '../server/combat'
import {day,getPass,policy,seasonAt,seasonMs,wallet} from '../server/ledger'
import {webhook,type Gateway} from '../server/payments'

let db:DB
let item:number
const start=seasonMs*600+10000
const g:Gateway={key:'sk_test_local',webhook:'whsec_local',origin:'https://example.org'}
const send=(user:number,action:string,fields:object={},key=randomUUID())=>economy(db,user,{key,action,...fields})
const listing=async(currency='credits')=>{
  await send(1,'list',{item,price:100,buyout:500,version:0,currency})
  return offers(db)[0]
}
const balance=(user:number)=>wallet(db,user)
const items=(user:number)=>roster(db,user).filter(h=>h.data.species>=0&&!h.data.recruit)
beforeEach(()=>{
  db=openDB()
  vi.spyOn(Date,'now').mockReturnValue(start)
  for(let i=1;i<=4;i++){
    db.prepare("INSERT INTO users(email,hash,last_ms,role) VALUES(?,'test',?,?)")
      .run('player'+i,start,i===4?'ADMIN':'USER')
    db.prepare('INSERT INTO wallets(user,gold,gems,credits) VALUES(?,1000,1000,1000)').run(i)
    play(db,i,{type:'state'})
  }
  item=addHero(db,1,soul(5))
})
afterEach(()=>{db.close();vi.restoreAllMocks();vi.unstubAllGlobals()})

it('impede duas compras do mesmo item e reaplica a mesma resposta em reenvios',async()=>{
  const {id,version}=await listing()
  const key=randomUUID()
  const a={id,version}
  const results=await Promise.allSettled([send(2,'buy',a,key),send(3,'buy',a)])
  expect(results.map(r=>r.status)).toEqual(['fulfilled','rejected'])
  await send(2,'buy',a,key)
  await expect(send(2,'buy',{id,version:2},key)).rejects.toThrow('Chave')
  expect(items(2)).toMatchObject([{id:item,user:2,version:2}])
  expect(items(1)).toHaveLength(0)
  expect(balance(1)).toMatchObject({credits:1000,escrow:440})
  expect(balance(2)).toMatchObject({credits:500,escrow:0})
  expect(balance(3).credits).toBe(1000)
  play(db,2,{type:'team',ids:[item]})
  await expect(send(2,'list',{item,price:100,currency:'credits',version:3})).rejects.toThrow()
  play(db,2,{type:'team',ids:[2]})
  await expect(send(2,'list',{item,price:1,currency:'credits',version:4})).rejects.toThrow()
})

it('bloqueia alteração de item em custódia, anúncio do recruta, autocompra e cancelamento indevido',async()=>{
  const {id,version}=await listing()
  const ref={id,version}
  expect(items(1).filter(h=>!h.listed)).toHaveLength(0)
  for(const type of ['lock','release']){
    expect(()=>play(db,1,{type,id:item,locked:true,version:1})).toThrow()
  }
  await expect(send(1,'buy',ref)).rejects.toThrow()
  await expect(send(3,'cancel',ref)).rejects.toThrow()
  await expect(send(1,'list',{item,price:1,version:1,currency:'gold'})).rejects.toThrow()
  const bop=roster(db,1)[0].id
  await expect(send(1,'list',{item:bop,price:100,version:0,currency:'gold'})).rejects.toThrow()
  await send(1,'cancel',ref)
  expect(items(1)[0].version).toBe(2)
  await expect(send(1,'list',{item,price:1,version:0,currency:'gold'})).rejects.toThrow()
})

it.each(['gold','credits'] as const)('devolve lance superado e liquida %s apenas uma vez',async currency=>{
  const {id}=await listing(currency)
  const held=currency==='gold'?'heldGold':'escrow'
  await send(2,'bid',{id,version:0,amount:100})
  expect(balance(2)[held]).toBe(100)
  await expect(send(3,'bid',{id,version:0,amount:120})).rejects.toThrow()
  await expect(send(1,'cancel',{id,version:1})).rejects.toThrow()
  await send(3,'bid',{id,version:1,amount:200})
  expect(balance(2)[held]).toBe(0)
  expect(balance(2)[currency]).toBe(1000)
  expect(balance(3)[held]).toBe(200)
  vi.mocked(Date.now).mockReturnValue(start+policy.listingHours*3600000)
  expire(db)
  expire(db)
  expect(items(3)[0].id).toBe(item)
  expect(balance(3)[held]).toBe(0)
  expect(balance(1)).toMatchObject(currency==='gold'?{gold:1170}:{credits:1000,escrow:176})
  expect(balance(3)[currency]).toBe(800)
})

it('reverte crédito, débito, entrega e histórico juntos se a auditoria abortar',async()=>{
  const {id}=await listing()
  await send(2,'bid',{id,version:0,amount:150})
  db.exec(`CREATE TRIGGER deny_sale BEFORE INSERT ON transaction_logs WHEN NEW.action='sale'
    BEGIN SELECT RAISE(ABORT,'denied'); END`)
  await expect(send(3,'buy',{id,version:1})).rejects.toThrow('denied')
  expect(balance(2)).toMatchObject({credits:850,escrow:150})
  expect(balance(3).credits).toBe(1000)
  expect(balance(1).credits).toBe(1000)
  expect(offers(db)[0]).toMatchObject({version:1,bid:150,bidder:2})
  expect(items(1)[0].id).toBe(item)
})

it('rejeita preço inválido e compras sem saldo, devolve item vencido sem lance',async()=>{
  for(const price of [-1,0,1.1,Number.MAX_SAFE_INTEGER]){
    await expect(send(1,'list',{item,price,version:0,currency:'gold'})).rejects.toThrow()
  }
  const {id}=await listing()
  db.exec('UPDATE wallets SET credits=10 WHERE user=2')
  await expect(send(2,'buy',{id,version:0})).rejects.toThrow('Saldo')
  vi.mocked(Date.now).mockReturnValue(start+day*2)
  expire(db)
  expect(offers(db)).toHaveLength(0)
  expect(items(1)[0].version).toBe(2)
})

it('reserva saque uma única vez e exige ADMIN, revisão e comprovante exclusivo',async()=>{
  const key=randomUUID(),fields={amount:600,pix:'pix@example.com'}
  await send(1,'withdraw',fields,key)
  await send(1,'withdraw',fields,key)
  expect(balance(1)).toMatchObject({credits:400,escrow:600})
  await expect(send(1,'withdraw',fields)).rejects.toThrow()
  const review={id:1,decision:'processing',version:0}
  await expect(send(1,'review',review)).rejects.toThrow()
  await expect(send(2,'review',review)).rejects.toThrow()
  await expect(send(4,'review',{...review,decision:'paid',proof:'proof-1'})).rejects.toThrow()
  await send(4,'review',review)
  const paid={id:1,version:1,decision:'paid',proof:'proof-1'}
  await send(4,'review',paid)
  await expect(send(4,'review',paid)).rejects.toThrow()
  expect(balance(1)).toMatchObject({credits:400,escrow:0})
  await send(2,'withdraw',fields)
  await send(4,'review',{...review,id:2})
  await expect(send(4,'review',{...paid,id:2})).rejects.toThrow()
  await send(4,'review',{id:2,version:1,decision:'rejected'})
  expect(balance(2)).toMatchObject({credits:1000,escrow:0})
  await expect(send(4,'review',{id:2,version:2,decision:'rejected'})).rejects.toThrow()
})

it('não duplica VIP nem trilhas do passe e separa temporadas durante o período offline',async()=>{
  const key=randomUUID()
  await send(1,'vip',{version:0},key)
  await send(1,'vip',{version:0},key)
  await expect(send(1,'vip',{version:0})).rejects.toThrow()
  expect(db.prepare('SELECT expires_ms FROM vip WHERE user=1').get()).toEqual({expires_ms:start+policy.vipDays*day})
  const season=seasonAt(start)
  const free={season,tier:0,premium:false}
  await expect(send(1,'claim',free)).rejects.toThrow()
  vi.mocked(Date.now).mockReturnValue(start+3600000)
  await send(1,'claim',free)
  await expect(send(1,'claim',free)).rejects.toThrow()
  await expect(send(1,'claim',{...free,premium:true})).rejects.toThrow()
  await send(1,'premium',{season})
  await expect(send(1,'premium',{season})).rejects.toThrow()
  await send(1,'claim',{...free,premium:true})
  expect(balance(1).gems).toBe(1000-policy.vipGems-policy.premiumGems+policy.freeGems[0]+policy.premiumGemsByTier[0])
  const boundary=(season+1)*seasonMs
  db.prepare('UPDATE users SET last_ms=? WHERE id=2').run(boundary-120000)
  vi.mocked(Date.now).mockReturnValue(boundary+120000)
  const h=play(db,2,{type:'state'}).state
  const xp=[season,season+1].map(i=>getPass(db,2,i).xp)
  expect(Math.min(...xp)).toBeGreaterThan(0)
  expect(xp[0]+xp[1]).toBe(h.kills*policy.killPoints)
  await expect(send(1,'claim',free)).rejects.toThrow()
})

it('valida o corpo bruto do Stripe e impede crédito por redirecionamento, replay ou evento divergente',async()=>{
  const fetcher=vi.fn(async()=>Response.json({id:'cs_test_order',url:'https://checkout.stripe.com/c/pay/order'}))
  vi.stubGlobal('fetch',fetcher)
  const http=request(api(db,'server-secret',g))
  const key=randomUUID()
  const cmd={action:'checkout',pack:0,key,credits:999999,cents:1}
  const res=await economy(db,1,cmd,g)
  await economy(db,1,cmd,g)
  expect(fetcher).toHaveBeenCalledTimes(1)
  expect(balance(1).credits).toBe(1000)
  if(!('id' in res)) throw Error('pedido ausente')
  const session={id:'cs_test_order',client_reference_id:res.id,metadata:{order:res.id},mode:'payment',
    currency:'brl',amount_total:policy.packs[0].cents,payment_status:'paid',payment_intent:'pi_1'}
  function signed(id:string,changes:object={},age=0){
    const raw=Buffer.from(JSON.stringify({id,livemode:false,type:'checkout.session.completed',data:{object:{...session,...changes}}}))
    const t=start/1000-age
    return {raw,header:'t='+t+',v1='+createHmac('sha256',g.webhook).update(t+'.').update(raw).digest('hex')}
  }
  function fire(id:string,changes:object={},age=0){
    const {raw,header}=signed(id,changes,age)
    webhook(db,g,raw,header)
  }
  for(const changes of [{amount_total:1},{id:'cs_wrong'},{currency:'usd'},{metadata:{order:randomUUID()}}]){
    expect(()=>fire('bad',changes)).toThrow()
  }
  expect(()=>fire('late',{},400)).toThrow()
  fire('unpaid',{payment_status:'unpaid'})
  const {raw,header}=signed('paid')
  await http.post('/api/stripe/webhook').set('Content-Type','application/json').set('Stripe-Signature',header).send(raw.toString()+' ').expect(409)
  expect(balance(1).credits).toBe(1000)
  await http.post('/api/stripe/webhook').set('Content-Type','application/json').set('Stripe-Signature',header).send(raw.toString()).expect(200)
  fire('paid')
  fire('new-event-same-payment')
  expect(balance(1).credits).toBe(1000+policy.packs[0].credits)
  expect(balance(2).credits).toBe(1000)
  expect(db.prepare("SELECT COUNT(*) n FROM transaction_logs WHERE action='deposit'").get()).toEqual({n:1})
})

it('compartilha as regras entre WebSocket e REST e nunca retorna a chave Pix de terceiros',async()=>{
  vi.restoreAllMocks()
  db.prepare('UPDATE users SET last_ms=?').run(Date.now())
  const server=api(db,'test-secret')
  server.listen(0,'127.0.0.1')
  await once(server,'listening')
  const address=server.address()
  if(!address||typeof address==='string') throw Error()
  const http=request(server)
  const ws=new WebSocket('ws://127.0.0.1:'+address.port+'/ws')
  try{
    await once(ws,'open')
    await http.get('/api/economy').expect(401)
    const {body}=await http.post('/api/register').send({email:'verify@example.com',password:'12345678'}).expect(200)
    await send(1,'withdraw',{amount:500,pix:'private@example.org'})
    const {id}=await listing()
    const auth='Bearer '+body.token
    const snapshot=await http.get('/api/economy').set('Authorization',auth).expect(200)
    expect(snapshot.text).not.toContain('private@example.org')
    expect(snapshot.body.admin).toBe(false)
    db.exec('UPDATE wallets SET credits=1000 WHERE user=5')
    ws.send(JSON.stringify({type:'auth',token:body.token}))
    await once(ws,'message')
    const cmd={type:'economy',action:'buy',id,version:0,key:randomUUID()}
    ws.send(JSON.stringify(cmd))
    let msg
    do{msg=JSON.parse(String((await once(ws,'message'))[0]))}while(msg.type==='tick')
    expect(msg.result).toEqual({id})
    await http.post('/api/economy').set('Authorization',auth).send(cmd).expect(200)
    expect(balance(5).credits).toBe(500)
    expect(items(5).map(h=>h.id)).toEqual([item])
  }finally{ws.terminate();server.close()}
})

it('serializa compradores em workers concorrentes com conexões WAL independentes',async()=>{
  const {Worker}=await import('node:worker_threads')
  const {mkdtempSync,rmSync}=await import('node:fs')
  const {tmpdir}=await import('node:os')
  const {join}=await import('node:path')
  const dir=mkdtempSync(join(tmpdir(),'auction-wal-'))
  const file=join(dir,'world.sqlite')
  vi.restoreAllMocks()
  const {id}=await listing()
  await db.backup(file)
  const shared=new SharedArrayBuffer(4)
  const startSignal=new Int32Array(shared)
  const workers=[2,3].map(user=>new Worker(`
    const {parentPort,workerData:{user,file,id,shared}}=require('node:worker_threads')
    const {require:load}=require('tsx/cjs/api')
    const {openDB}=load('./server/db.ts',process.cwd()+'/worker.cjs')
    const {economy}=load('./server/economy.ts',process.cwd()+'/worker.cjs')
    const connection=openDB(file)
    parentPort.postMessage('ready')
    Atomics.wait(new Int32Array(shared),0,0,5000)
    economy(connection,user,{action:'buy',id,version:0,key:require('node:crypto').randomUUID()})
      .then(()=>parentPort.postMessage('ok'),e=>parentPort.postMessage(e.message))
      .finally(()=>connection.close())
  `,{eval:true,workerData:{file,user,id,shared}}))
  try{
    await Promise.all(workers.map(w=>once(w,'message')))
    const completed=Promise.all(workers.map(w=>once(w,'message')))
    Atomics.store(startSignal,0,1)
    Atomics.notify(startSignal,0)
    const results=(await completed).flat()
    expect(results.filter(s=>s==='ok')).toHaveLength(1)
    expect(results.some(s=>s.includes('encerrada'))).toBe(true)
    const final=openDB(file)
    try{
      expect(wallet(final,1)).toMatchObject({credits:1000,escrow:440})
      expect(wallet(final,2).credits+wallet(final,3).credits).toBe(1500)
      expect(final.prepare('SELECT count(*) n FROM heroes WHERE position IS NULL AND user IN (2,3)').get()).toEqual({n:1})
      expect(offers(final)).toHaveLength(0)
    }finally{final.close()}
  }finally{
    await Promise.all(workers.map(w=>w.terminate()))
    rmSync(dir,{recursive:true})
  }
},15000)

it('separa reservas de saque e lance no mesmo saldo sem permitir gastar a reserva',async()=>{
  const {id}=await listing()
  await send(2,'bid',{id,amount:400,version:0})
  await send(2,'withdraw',{pix:'test@example.com',amount:600})
  expect(balance(2)).toMatchObject({escrow:1000,credits:0})
  await expect(send(2,'buy',{id,version:1})).rejects.toThrow('Saldo')
  expect(balance(2)).toMatchObject({escrow:1000,credits:0})
  await send(3,'buy',{id,version:1})
  expect(balance(2)).toMatchObject({escrow:600,credits:400})
  await send(4,'review',{id:1,version:0,decision:'rejected'})
  expect(balance(2)).toMatchObject({escrow:0,credits:1000})
})

it('retoma checkout após perda de conexão sem criar outro pedido ou alterar o saldo',async()=>{
  const calls:RequestInit[]=[]
  vi.stubGlobal('fetch',async(_url:string,opts:RequestInit)=>{
    calls.push(opts)
    if(calls.length===1) throw Error('timeout')
    return Response.json({id:'cs_recovered',url:'https://checkout.stripe.com/c/pay/resume'})
  })
  const cmd={action:'checkout',pack:2,key:randomUUID()}
  await expect(economy(db,1,cmd)).rejects.toThrow('indisponíveis')
  await expect(economy(db,1,cmd,g)).rejects.toThrow('Retome')
  const {id}=db.prepare<[],{id:string}>('SELECT id FROM payments').get()!
  await expect(economy(db,2,{action:'resume',id},g)).rejects.toThrow()
  await economy(db,1,{action:'resume',id},g)
  await economy(db,1,cmd,g)
  expect(calls).toHaveLength(2)
  expect(calls[0].headers).toEqual(calls[1].headers)
  expect((calls[0].body as URLSearchParams).get('line_items[0][price_data][unit_amount]')).toBe(String(policy.packs[2].cents))
  expect(db.prepare('SELECT count(*) n FROM payments').get()).toEqual({n:1})
  expect(balance(1).gems).toBe(1000)
})
