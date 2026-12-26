import {z} from 'zod'
import type {DB} from './db'
import {audit,check,move} from './ledger'
import {newOrder} from './payments'
import {economy} from './economy'

export function admin(db:DB,user:number,route:string,body:unknown,read:boolean){
  if(read){
    switch(route){
      case 'metrics':return db.prepare(`SELECT
        total(CASE WHEN action='rewards' THEN json_extract(details,'$.gold')
          WHEN action IN ('hunt','chest','demo_seed') THEN json_extract(details,'$.delta.gold') END) goldIssued,
        total(CASE WHEN action='sale' AND json_extract(details,'$.currency')='gold' THEN json_extract(details,'$.fee')
          WHEN action='enchant' THEN json_extract(details,'$.result.cost')
          WHEN action IN ('temple','supplies','repair','train','craft') THEN -json_extract(details,'$.delta.gold') END) goldBurned,
        total(CASE WHEN action='sale' AND json_extract(details,'$.currency')='credits' THEN json_extract(details,'$.price') END) volume,
        total(CASE WHEN action='sale' AND json_extract(details,'$.currency')='credits' THEN json_extract(details,'$.fee') END) rake,
        (SELECT total(fee) FROM withdrawals WHERE state='paid') withdrawalFeeCents FROM transaction_logs`).get()
      case 'withdrawals':return db.prepare("SELECT * FROM withdrawals WHERE state IN ('pending','processing')").all()
      case 'audit':{
        const {account}=z.object({account:z.coerce.number().int().positive()}).parse(body)
        return db.prepare('SELECT * FROM transaction_logs WHERE user=? ORDER BY id DESC LIMIT 500').all(account)
      }
      default:throw new Error('Rota desconhecida')
    }
  }
  if(route==='review')return economy(db,user,{...body as object,action:'review'})
  return db.transaction(()=>{
    switch(route){
      case 'events':{
        const rate=z.union([z.literal(1),z.literal(2)])
        const x=z.object({xp:rate,drops:rate}).parse(body)
        db.prepare('UPDATE events SET xp=?,drops=?').run(x.xp,x.drops)
        db.prepare('INSERT OR REPLACE INTO event_history VALUES(?,?,?)').run(Date.now(),x.xp,x.drops)
        audit(db,user,route,x);break
      }
      case 'ban':{
        const x=z.object({account:z.number().int().positive(),banned:z.boolean()}).parse(body)
        check(db.prepare("UPDATE users SET banned=? WHERE id=? AND role='USER'").run(Number(x.banned),x.account).changes)
        audit(db,user,route,x);break
      }
      case 'coupon':{
        const x=z.object({code:z.string().min(4).max(40),gems:z.number().int().positive().max(100000)}).parse(body)
        check(db.prepare('INSERT OR IGNORE INTO coupons VALUES(?,?)').run(x.code,x.gems).changes)
        audit(db,user,route,x);break
      }
      case 'simulate':{
        check(process.env.NODE_ENV==='development'||process.env.NODE_ENV==='test')
        const x=z.object({account:z.number().int().positive(),pack:z.number().int().nonnegative(),key:z.string().uuid()}).parse(body)
        const event='dev:'+x.key
        if(db.prepare('SELECT 1 FROM processed_webhooks WHERE idempotency_key=?').get(event))return {duplicate:true}
        const {id}=newOrder(db,x.account,x.pack)
        const row=db.prepare<[string],{credits:number,gems:number}>('SELECT credits,gems FROM payments WHERE id=?').get(id)!
        check(db.prepare("UPDATE payments SET state='paid',provider='dev',intent=?,version=1 WHERE id=? AND version=0").run(event,id).changes)
        db.prepare('INSERT INTO processed_webhooks VALUES(?,?)').run(event,id)
        move(db,x.account,row,'deposit',id)
        audit(db,user,route,{...x,id});break
      }
      default:check(false)
    }
    return {ok:true}
  }).immediate()
}
