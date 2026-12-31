import type {DB} from './db'
import {b} from './combat'

export class RuleError extends Error {}
export function check(ok:unknown,message='Ação inválida'):asserts ok {
  if(!ok) throw new RuleError(message)
}
export const policy=b.economy
export const day=86400000
export const seasonMs=policy.seasonDays*day
export const seasonAt=(ms:number)=>Math.floor(ms/seasonMs)
export type Wallet={gold:number,credits:number,gems:number,heldGold:number,escrow:number,version:number}
export type Pass={season:number,xp:number,premium:number,claimed:string,version:number}

export function audit(db:DB,user:number,action:string,data:unknown){
  return Number(db.prepare(`INSERT INTO transaction_logs(user,at_ms,action,details,previous,hash)
    SELECT @user,@time,@action,@data,prev,log_hash(prev,@user,@time,@action,@data)
    FROM (SELECT coalesce((SELECT hash FROM transaction_logs ORDER BY id DESC LIMIT 1),'') prev)`)
    .run({user,time:Date.now(),action,data:JSON.stringify(data)}).lastInsertRowid)
}
export function wallet(db:DB,user:number){
  const row=db.prepare<[number],Wallet>('SELECT * FROM wallets WHERE user=?').get(user)
  check(row,'Carteira indisponível')
  return row
}
export function move(db:DB,user:number,delta:Partial<Omit<Wallet,'version'>>,reason:string,ref:string|number){
  check(db.inTransaction)
  const w=wallet(db,user)
  const fields=['gold','gems','credits','heldGold','escrow'] as const
  for(const field of fields){
    w[field]+=delta[field]??0
    check(Number.isSafeInteger(w[field])&&w[field]>=0,'Saldo insuficiente ou acima do limite')
  }
  check(db.prepare(`UPDATE wallets SET gold=@gold,gems=@gems,credits=@credits,
    heldGold=@heldGold,escrow=@escrow,version=version+1 WHERE user=@user AND version=@version`)
    .run({...w,user}).changes,'Carteira desatualizada')
  audit(db,user,reason,{ref,delta,version:w.version+1})
}

export function getPass(db:DB,user:number,season:number):Pass {
  return db.prepare<[number,number],Pass>('SELECT * FROM battle_pass WHERE user=? AND season=?').get(user,season)
    ?? {season,xp:0,premium:0,claimed:'[]',version:0}
}
export function savePass(db:DB,user:number,pass:Pass){
  const p={...pass,user}
  check(db.prepare(`INSERT INTO battle_pass(user,season,xp,premium,claimed,version)
    VALUES(@user,@season,@xp,@premium,@claimed,1) ON CONFLICT(user,season)
    DO UPDATE SET xp=@xp,premium=@premium,claimed=@claimed,version=version+1
    WHERE version=@version`).run(p).changes,'Passe desatualizado')
}
