import {repairCost,craftCost} from './rules'
import {z} from 'zod'
import {c,b} from './combat'
import {check,day,move,policy} from './ledger'
import type {DB} from './db'

export const extras=[
  z.object({action:z.literal('shop'),product:z.enum(['bag','scroll']),hero:z.number().int().optional()}),
  z.object({action:z.literal('redeem'),code:z.string().min(4).max(40)}),
  z.object({action:z.literal('filter'),mode:z.enum(['sell','salvage','keep']),rarity:z.number().int().min(0).max(5),score:z.number().int().nonnegative()}),
  z.object({action:z.literal('use'),hero:z.number().int(),resource:z.enum(['ore','herbs','dust','potion','repair','train','chest']),item:z.number().int().optional(),version:z.number().int().optional()})
] as const
const empty={hero:0,bag:0,pet:false,mount:false,title:'',boost:0,chests:0,mode:'keep',score:0,rarity:0,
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
    case 'scroll':scroll(db,user);break
    case 'chest':p.chests++;break
  }
  store(db,user,p)
}
function scroll(db:DB,user:number,hero?:number){
  check(db.prepare('UPDATE professions SET scrolls=scrolls+1 WHERE hero=(SELECT id FROM heroes WHERE user=? AND (? IS NULL OR id=?) ORDER BY id LIMIT 1)')
    .run(user,hero??null,hero??null).changes,'Herói necessário')
}
export function extra(db:DB,user:number,x:z.infer<typeof extras[number]>,now:number){
  const p=perks(db,user)
  if(x.action==='redeem'){
    const gems=db.prepare('SELECT gems FROM coupons WHERE code=?').pluck().get(x.code)
    check(typeof gems==='number'&&db.prepare('INSERT OR IGNORE INTO redemptions VALUES(?,?)').run(x.code,user).changes)
    move(db,user,{gems},'coupon',x.code)
  }else if(x.action==='shop'){
    const product=x.product
    const costs={bag:policy.bagGems,scroll:policy.scrollGems}
    move(db,user,{gems:-costs[product]},'shop',product)
    if(product==='scroll')scroll(db,user,x.hero)
    else p[product]++
  }else if(x.action==='filter'){
    check(db.prepare('SELECT 1 FROM vip WHERE user=? AND expires_ms>?').get(user,now))
    p.mode=x.mode;p.score=x.score;p.rarity=x.rarity
  }else{
    const {hero,resource:r}=x
    check(db.prepare('SELECT 1 FROM heroes WHERE user=? AND id=?').get(user,hero))
    if(r==='chest'){
      check(p.chests>0);p.chests--
      move(db,user,{gold:policy.chestGold},'chest',hero)
    }else if(r==='train'||r==='repair'){
      const bill=Number(db.prepare("SELECT json_extract(state,'$.repairBill') FROM heroes WHERE id=?").pluck().get(hero))
      move(db,user,{gold:-(r==='train'?policy.training:repairCost(bill))},r,hero)
      db.prepare(r==='train'?"UPDATE heroes SET state=json_set(state,'$.training',coalesce(json_extract(state,'$.training'),0)+1) WHERE id=?":
        "UPDATE heroes SET state=json_set(state,'$.durability',?,'$.repairBill',0) WHERE id=?").run(...(r==='train'?[hero]:[policy.durability,hero]))
    }else if(x.item!==undefined){
      check(db.prepare(`DELETE FROM inventory WHERE user=? AND id=? AND version=? AND slot=-2 AND json_extract(data,'$.name')=?
        AND NOT EXISTS (SELECT 1 FROM auctions WHERE item=inventory.id)`).run(user,x.item,x.version,c.commerce[r]).changes)
      if(r==='potion')db.prepare("UPDATE heroes SET state=json_set(state,'$.buff',?) WHERE id=?").run(b.buffSeconds,hero)
      else db.prepare('UPDATE professions SET '+r+'='+r+'+1 WHERE hero=?').run(hero)
    }else{
      const field=r==='potion'?'herbs':r,n=r==='potion'?b.herbCost:1
      check(db.prepare('UPDATE professions SET '+field+'='+field+'-? WHERE hero=? AND '+field+'>=?').run(n,hero,n).changes)
      if(r==='potion')move(db,user,{gold:-craftCost(1)},'craft',hero)
      db.prepare("INSERT INTO inventory(user,data,slot,binding,bound) VALUES(?,?,-2,'BoE',0)")
        .run(user,JSON.stringify({name:c.commerce[r],rarity:1,tier:0,legend:-1,stats:[]}))
    }
  }
  store(db,user,p)
  return {action:x.action}
}
