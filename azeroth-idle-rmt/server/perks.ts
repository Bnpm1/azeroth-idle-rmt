import {z} from 'zod'
import {c} from './combat'
import {check,day,move,policy} from './ledger'
import type {DB} from './db'

export const extras=[
  z.object({action:z.literal('shop'),product:z.literal('bag')}),
  z.object({action:z.literal('redeem'),code:z.string().min(4).max(40)}),
  z.object({action:z.literal('use'),resource:z.literal('chest')})
] as const
const empty={bag:0,pet:false,mount:false,title:'',boost:0,chests:0,
  missions:{} as Record<string,number>}
export type Perks=typeof empty
export function perks(db:DB,user:number):Perks{
  const raw=db.prepare('SELECT perks FROM users WHERE id=?').pluck().get(user) as string
  return {...empty,missions:{},...JSON.parse(raw)}
}
export function store(db:DB,user:number,p:Perks){
  check(db.prepare('UPDATE users SET perks=? WHERE id=?').run(JSON.stringify(p),user).changes)
}
export function missions(p:Perks,now:number){
  return [policy.daily,policy.weekly].map((targets,i)=>{
    const key=i+':'+Math.floor(now/(day*(i?7:1)))
    return {key,targets,count:p.missions[key]??0}
  })
}
export function grant(db:DB,user:number,tier:number,premium:boolean,now:number){
  const p=perks(db,user)
  switch((premium?policy.premiumRewards:policy.freeRewards)[tier%5]){
    case 'pet':p.pet=true;break
    case 'mount':p.mount=true;break
    case 'title':p.title=c.commerce.title;break
    case 'boost':p.boost=Math.max(now,p.boost)+policy.boostMinutes*60000;break
    case 'chest':p.chests++;break
  }
  store(db,user,p)
}
export function extra(db:DB,user:number,x:z.infer<typeof extras[number]>){
  const p=perks(db,user)
  if(x.action==='redeem'){
    const gems=db.prepare('SELECT gems FROM coupons WHERE code=?').pluck().get(x.code)
    check(typeof gems==='number'&&db.prepare('INSERT OR IGNORE INTO redemptions VALUES(?,?)').run(x.code,user).changes)
    move(db,user,{gems},'coupon',x.code)
  }else if(x.action==='shop'){
    move(db,user,{gems:-policy.bagGems},'shop',x.product)
    p.bag++
  }else{
    check(p.chests>0)
    p.chests--
    move(db,user,{gold:policy.chestGold},'chest',user)
  }
  store(db,user,p)
  return {action:x.action}
}
