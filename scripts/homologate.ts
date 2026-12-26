import Database from 'better-sqlite3'
import {reconcile} from '../server/reconcile'
import {gateway,type Order} from '../server/payments'
import {check} from '../server/ledger'

async function verify(){
  const g=gateway()
  if(!g||!g.key.startsWith('sk_test_')){
    console.error('Homologação externa pendente. Configure Stripe de teste, webhook e PUBLIC_URL.')
    process.exitCode=2
    return
  }
  const db=new Database(process.env.DB_PATH??'game.sqlite',{readonly:true,fileMustExist:true})
  try{
    check(reconcile(db).ok,'Divergência na conciliação local')
    const rows=db.prepare<[],Order & {intent:string}>(`SELECT * FROM payments
      WHERE state='paid' AND session GLOB 'cs_test_*' ORDER BY created DESC LIMIT 25`).all()
    check(rows.length,'Complete um checkout de teste com o webhook configurado')
    for(const order of rows){
      const response=await fetch('https://api.stripe.com/v1/checkout/sessions/'+encodeURIComponent(order.session!),{
        headers:{Authorization:'Bearer '+g.key},signal:AbortSignal.timeout(10000)
      })
      check(response.ok,'Não foi possível consultar o Stripe de teste')
      const s=await response.json()
      check(s.livemode===false&&s.payment_status==='paid'&&s.currency==='brl'&&s.amount_total===order.cents&&
        s.payment_intent===order.intent&&s.id===order.session&&s.client_reference_id===order.id&&
        s.metadata?.order===order.id,'Pedido divergente do Stripe')
      check(db.prepare('SELECT 1 FROM payment_events WHERE payment=?').get(order.id),'Webhook ausente')
    }
    console.log('Pedidos conciliados com Stripe de teste',rows.length)
  }finally{db.close()}
}
await verify()
