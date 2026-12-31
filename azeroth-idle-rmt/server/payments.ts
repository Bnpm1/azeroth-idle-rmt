import {createHmac,randomUUID,timingSafeEqual} from 'node:crypto'
import {z} from 'zod'
import type {DB} from './db'
import {audit,check,move,policy,RuleError} from './ledger'

export type Gateway={key:string,webhook:string,origin:string}
export function gateway():Gateway|undefined {
  const {STRIPE_SECRET_KEY:key,STRIPE_WEBHOOK_SECRET:webhook,PUBLIC_URL}=process.env
  if(!key || !webhook || !PUBLIC_URL) return
  const u=new URL(PUBLIC_URL)
  if(!/^sk_(live|test)_/.test(key)||!webhook.startsWith('whsec_')||
     (u.protocol!=='https:'&&!(key.startsWith('sk_test_')&&['localhost','127.0.0.1'].includes(u.hostname)))) {
    throw Error('Verifique a configuração do Stripe e PUBLIC_URL')
  }
  return {key,webhook,origin:u.origin}
}
export type Order={provider:string,id:string,user:number,cents:number,credits:number,gems:number,
  session:string|null,url:string|null,state:'creating'|'open'|'paid'|'expired',version:number,created:number}

export function newOrder(db:DB,user:number,pack:number){
  const packData=policy.packs[pack]
  check(db.inTransaction && packData,'Pacote inválido')
  const p={...packData}
  if(p.credits)p.cents=Math.round(p.credits*policy.centsPerCredit/policy.unitsPerCredit)
  const id=randomUUID()
  db.prepare(`INSERT INTO payments(id,user,cents,credits,gems,state,created) VALUES(?,?,?,?,?,'creating',?)`)
    .run(id,user,p.cents,p.credits,p.gems,Date.now())
  audit(db,user,'order',{id,...p})
  return {id}
}
export async function checkout(db:DB,user:number,id:string,g:Gateway){
  const get=()=>db.prepare<[string,number],Order>("SELECT * FROM payments WHERE id=? AND user=? AND provider='stripe'").get(id,user)
  const o=get()
  check(o,'Pedido inexistente')
  if(o.state!=='creating') return {id,url:o.state==='open'?o.url:null,state:o.state}
  check(Date.now()-o.created<23*3600000,'Pedido vencido')
  const body=new URLSearchParams({
    mode:'payment',client_reference_id:id,'metadata[order]':id,
    success_url:g.origin+'/?checkout=return',cancel_url:g.origin+'/?checkout=cancel',
    'line_items[0][quantity]':'1','line_items[0][price_data][currency]':'brl',
    'line_items[0][price_data][unit_amount]':String(o.cents),
    'line_items[0][price_data][product_data][name]':o.credits?o.credits+' créditos RMT':o.gems+' gemas'
  })
  // Network I/O stays outside SQLite locks. All attempts for this order share the same Stripe key.
  let session:{id:string,url:string}
  try{
    const response=await fetch('https://api.stripe.com/v1/checkout/sessions',{
      method:'POST',headers:{Authorization:'Bearer '+g.key,'Idempotency-Key':id},
      body,signal:AbortSignal.timeout(12000)
    })
    if(!response.ok) throw Error()
    session=z.object({id:z.string().startsWith('cs_'),url:z.string().startsWith('https://checkout.stripe.com/')})
      .parse(await response.json())
  }catch{
    throw new RuleError('Checkout indisponível. Retome o pedido na carteira.')
  }
  return db.transaction(()=>{
    const current=get()!
    if(current.state==='creating'){
      check(db.prepare(`UPDATE payments SET session=?,url=?,state='open',version=version+1
        WHERE id=? AND version=? AND state='creating'`).run(session.id,session.url,id,o.version).changes)
      audit(db,user,'checkout',{id,session:session.id})
    }else check(current.session===session.id)
    const saved=get()!
    return {id,url:saved.state==='open'?saved.url:null,state:saved.state}
  }).immediate()
}

export function webhook(db:DB,g:Gateway,raw:Buffer,header:string){
  const parts=header.split(',')
  const timestamp=parts.find(p=>p.startsWith('t='))?.slice(2)
  check(timestamp&&/^\d+$/.test(timestamp)&&Math.abs(Date.now()/1000-Number(timestamp))<=300,'Evento vencido')
  const digest=createHmac('sha256',g.webhook).update(timestamp+'.').update(raw).digest()
  check(parts.some(p=>/^v1=[0-9a-f]{64}$/.test(p)&&timingSafeEqual(Buffer.from(p.slice(3),'hex'),digest)),'Assinatura inválida')
  const event=z.object({id:z.string().min(1),type:z.string(),livemode:z.boolean(),data:z.object({object:z.unknown()})})
    .parse(JSON.parse(raw.toString()))
  check(event.livemode===g.key.startsWith('sk_live_'),'Ambiente incorreto')
  const expired=event.type==='checkout.session.expired'
  if(!expired&&!['checkout.session.completed','checkout.session.async_payment_succeeded'].includes(event.type)) return
  const s=z.object({id:z.string(),client_reference_id:z.string().uuid(),currency:z.literal('brl'),
    amount_total:z.number().int(),mode:z.literal('payment'),payment_status:z.string(),
    payment_intent:z.string().nullable().optional(),metadata:z.object({order:z.string()})}).parse(event.data.object)
  db.transaction(()=>{
    if(db.prepare('SELECT 1 FROM processed_webhooks WHERE idempotency_key=?').get(event.id)) return
    const o=db.prepare<[string],Order>('SELECT * FROM payments WHERE id=? AND provider=\'stripe\'').get(s.client_reference_id)
    check(o&&s.metadata.order===o.id&&o.session===s.id&&o.cents===s.amount_total,'Pedido divergente')
    db.prepare('INSERT INTO processed_webhooks VALUES(?,?)').run(event.id,o.id)
    db.prepare('INSERT INTO payment_events VALUES(?,?,?)').run(event.id,o.id,Date.now())
    audit(db,o.user,'webhook',{id:o.id,event:event.id,type:event.type})
    if(o.state!=='open'||(!expired&&s.payment_status!=='paid')) return
    check(expired||!!s.payment_intent,'Pagamento sem referência')
    check(db.prepare(`UPDATE payments SET state=?,intent=?,version=version+1,url=NULL
      WHERE id=? AND version=? AND state='open'`)
      .run(expired?'expired':'paid',expired?null:s.payment_intent,o.id,o.version).changes)
    if(!expired) move(db,o.user,{credits:o.credits,gems:o.gems},'deposit',o.id)
  }).immediate()
}
