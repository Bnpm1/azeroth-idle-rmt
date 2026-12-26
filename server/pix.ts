import {createHmac,timingSafeEqual} from 'node:crypto'
import {z} from 'zod'
import type {DB} from './db'
import {audit,check,move} from './ledger'
import {newOrder,type Order} from './payments'

const mp='https://api.mercadopago.com/v1/payments'
const asaas='https://api.asaas.com/v3/payments'
function secret(key:string){
  const value=process.env[key]
  check(value,'Adaptador indisponível')
  return value
}
async function call(url:string,headers:Record<string,string>,body?:object){
  const response=await fetch(url,{method:body?'POST':'GET',headers:{...headers,'Content-Type':'application/json'},
    body:body?JSON.stringify(body):undefined,signal:AbortSignal.timeout(12000)})
  check(response.ok,'Falha no provedor')
  return response.json() as Promise<unknown>
}
function equal(expected:string,actual:string){
  const a=Buffer.from(expected),b=Buffer.from(actual)
  check(a.length===b.length&&timingSafeEqual(a,b),'Assinatura inválida')
}

export async function pix(db:DB,user:number,body:unknown){
  const {provider,pack,key}=z.object({provider:z.enum(['mp','asaas']),pack:z.number().int().nonnegative(),key:z.string().uuid()}).parse(body)
  const token=secret(provider==='mp'?'MP_TOKEN':'ASAAS_KEY')
  const customer=provider==='asaas'?secret('ASAAS_CUSTOMER_'+user):undefined
  const o=db.transaction(()=>{
    const previous=db.prepare('SELECT response FROM requests WHERE user=? AND key=?').pluck().get(user,key)
    check(!previous,'Pedido já iniciado. Consulte o extrato.')
    const {id}=newOrder(db,user,pack)
    db.prepare('INSERT INTO requests VALUES(?,?,?,?)').run(user,key,'pix',JSON.stringify({id}))
    check(db.prepare('UPDATE payments SET provider=?,version=1 WHERE id=? AND version=0').run(provider,id).changes)
    return db.prepare<[string],Order>('SELECT * FROM payments WHERE id=?').get(id)!
  }).immediate()
  const value=o.cents/100
  let session:string,url:string
  if(provider==='mp'){
    const email=db.prepare('SELECT email FROM users WHERE id=?').pluck().get(user)
    const r=z.object({id:z.number().int().safe(),point_of_interaction:z.object({transaction_data:z.object({
      ticket_url:z.string().url().startsWith('https://')})})}).parse(await call(mp,{Authorization:'Bearer '+token,'X-Idempotency-Key':o.id},
      {payment_method_id:'pix',transaction_amount:value,description:o.id,external_reference:o.id,payer:{email}}))
    session=String(r.id);url=r.point_of_interaction.transaction_data.ticket_url
  }else{
    const r=z.object({id:z.string(),invoiceUrl:z.string().startsWith('https://')}).parse(await call(asaas,{access_token:token},
      {billingType:'PIX',value,customer,externalReference:o.id,dueDate:new Date(Date.now()+86400000).toISOString().slice(0,10)}))
    session=r.id;url=r.invoiceUrl
  }
  return db.transaction(()=>{
    check(db.prepare("UPDATE payments SET state='open',session=?,url=?,version=version+1 WHERE id=? AND version=?")
      .run(session,url,o.id,o.version).changes)
    audit(db,user,'pix',{provider,id:o.id,session})
    return {id:o.id,url}
  }).immediate()
}

export async function notification(db:DB,provider:string,body:unknown,query:unknown,header:(key:string)=>string){
  let session:string,id:string,value:number
  if(provider==='mp'){
    session=z.string().regex(/^\d+$/).parse(query)
    const sig=Object.fromEntries(header('x-signature').split(',').map(s=>s.trim().split('=')))
    const request=header('x-request-id')
    check(request&&sig.ts&&sig.v1)
    const manifest='id:'+session+';request-id:'+request+';ts:'+sig.ts+';'
    equal(createHmac('sha256',secret('MP_WEBHOOK_SECRET')).update(manifest).digest('hex'),sig.v1)
    const p=z.object({status:z.literal('approved'),currency_id:z.literal('BRL'),payment_method_id:z.literal('pix'),
      external_reference:z.string(),transaction_amount:z.number()}).parse(await call(mp+'/'+session,{Authorization:'Bearer '+secret('MP_TOKEN')}))
    id=p.external_reference;value=p.transaction_amount
  }else{
    check(provider==='asaas')
    equal(secret('ASAAS_WEBHOOK_TOKEN'),header('asaas-access-token'))
    session=z.object({payment:z.object({id:z.string().regex(/^pay_\w+$/)})}).parse(body).payment.id
    const p=z.object({status:z.literal('RECEIVED'),billingType:z.literal('PIX'),externalReference:z.string(),value:z.number()})
      .parse(await call(asaas+'/'+session,{access_token:secret('ASAAS_KEY')}))
    id=p.externalReference;value=p.value
  }
  db.transaction(()=>{
    const event=provider+':'+session
    if(db.prepare('SELECT 1 FROM processed_webhooks WHERE idempotency_key=?').get(event))return
    const o=db.prepare<[string,string,string],Order>("SELECT * FROM payments WHERE id=? AND provider=? AND session=? AND state='open'").get(id,provider,session)
    check(o&&Math.round(value*100)===o.cents)
    db.prepare('INSERT INTO processed_webhooks VALUES(?,?)').run(event,id)
    check(db.prepare("UPDATE payments SET state='paid',intent=?,url=NULL,version=version+1 WHERE id=? AND version=?").run(event,id,o.version).changes)
    move(db,o.user,{credits:o.credits,gems:o.gems},'deposit',id)
    audit(db,o.user,'webhook',{id,event})
  }).immediate()
}
