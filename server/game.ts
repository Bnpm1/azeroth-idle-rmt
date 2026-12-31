import {legacyCommand,performLegacy,legacyView} from './services/legacy'
import {z} from 'zod'
import {b,c,stats,required,trainingCost} from './combat'
import {upkeepStatus} from '../shared/upkeep'
import {wardQuote} from '../shared/ward'
import {World,check,roster} from './world'
import {audit,move,wallet,policy} from './ledger'
import {perks} from './perks'
import {sacrifice} from './services/temple'
import type {DB} from './db'

const index=z.number().int().nonnegative().safe()
const commands=z.discriminatedUnion('type',[
  legacyCommand,
  z.object({type:z.literal('state')}),
  z.object({type:z.literal('tick')}),
  z.object({type:z.literal('train')}),
  z.object({type:z.literal('autoRelease'),below:index.max(1000)}),
  z.object({type:z.literal('map'),zone:index}),
  z.object({type:z.literal('team'),ids:z.array(index).min(1).max(b.teamLimit)}),
  z.object({type:z.literal('lock'),id:index,version:index,locked:z.boolean()}),
  z.object({type:z.literal('release'),id:index,version:index}),
  z.object({type:z.literal('ward'),expectedFee:index,ids:z.array(index).length(b.temple.count)}).strict(),
  z.object({type:z.literal('sacrifice'),ids:z.array(index).length(b.temple.count)}),
  z.object({type:z.literal('supply'),kind:z.enum(['potions','orbs']),tier:index,quantity:index.min(1).max(1000),key:z.string().uuid()}),
  z.object({type:z.literal('auto'),auto:z.boolean().optional(),smart:z.boolean().optional(),potion:index,orb:index,minRarity:index.max(c.rarities.length-1).optional(),threshold:z.union([z.literal(0),z.literal(25),z.literal(50),z.literal(70)])})
])
function action(w:World,x:z.infer<typeof commands>){
  const {db,user,state:s}=w
  switch(x.type){
    case 'state':case 'tick':return
    case 'autoRelease':s.releaseBelow=x.below/100;break
    case 'legacy':if(!performLegacy(w,x))return;break
    case 'train':
      check(s.trainedUntil<=w.now,'Treino já ativo')
      s.trainedUntil=w.now+b.training.hours*3600000
      move(db,user,{gold:-trainingCost(s.level)},'train',s.trainedUntil)
      break
    case 'map':
      check(c.zones[x.zone]?.min<=s.level,'Zona bloqueada')
      check(!s.rest&&x.zone!==s.zone)
      s.zone=x.zone
      s.enemy=null
      s.event=null
      break
    case 'team':{
      check(!s.rest&&new Set(x.ids).size===x.ids.length)
      const all=roster(db,user)
      const team=x.ids.map(id=>all.find(h=>h.id===id&&!h.listed))
      check(team.every(Boolean)&&team.some(h=>h?.hp),'Equipe indisponível')
      db.prepare('UPDATE heroes SET position=NULL,version=version+1 WHERE user=? AND position IS NOT NULL').run(user)
      const assign=db.prepare('UPDATE heroes SET position=?,hp=min(hp,?),version=version+1 WHERE user=? AND id=?')
      x.ids.forEach((id,i)=>check(assign.run(i,stats(team[i]!.data,s.level,team[i]!.bond)[0],user,id).changes))
      break
    }
    case 'lock':
      check(db.prepare(`UPDATE heroes SET locked=?,version=version+1 WHERE user=? AND id=? AND version=?
        AND json_extract(data,'$.species')>=0 AND coalesce(json_extract(data,'$.recruit'),0)=0 AND NOT EXISTS(SELECT 1 FROM auctions WHERE item=heroes.id)`)
        .run(Number(x.locked),user,x.id,x.version).changes)
      break
    case 'release':
      check(db.prepare(`DELETE FROM heroes WHERE user=? AND id=? AND version=? AND locked=0 AND position IS NULL
        AND json_extract(data,'$.species')>=0 AND coalesce(json_extract(data,'$.recruit'),0)=0 AND NOT EXISTS(SELECT 1 FROM auctions WHERE item=heroes.id)`)
        .run(user,x.id,x.version).changes)
      break
    case 'auto':
      check(b.potions[x.potion]&&b.orbs[x.orb])
      s.auto=x.auto??s.auto
      s.smart=x.smart??s.smart
      s.minRarity=x.minRarity??s.minRarity
      s.threshold=x.threshold;s.potion=x.potion;s.orb=x.orb
      break
    case 'supply':{
      const product=b[x.kind][x.tier]
      check(product)
      const payload=JSON.stringify(x)
      const prior=db.prepare('SELECT payload FROM requests WHERE user=? AND key=?').pluck().get(user,x.key)
      if(prior){check(prior===payload);return}
      db.prepare("INSERT INTO requests VALUES(?,?,?,'{}')").run(user,x.key,payload)
      move(db,user,{gold:-product.cost*x.quantity},'supplies',x.key)
      s[x.kind][x.tier]+=x.quantity
      break
    }
    case 'sacrifice':sacrifice(w,x.ids,'xp');break
    case 'ward':sacrifice(w,x.ids,'ward',x.expectedFee);break
  }
  w.save()
  audit(db,user,x.type,x)
}
export function play(db:DB,user:number,input:unknown){
  const x=commands.parse(input),now=Date.now()
  const progress=db.transaction(()=>new World(db,user,now).settle()).immediate()
  return db.transaction(()=>{
    const w=new World(db,user,now)
    action(w,x)
    const heroes=roster(db,user,x.type==='tick').map(h=>{
      const attributes=stats(h.data,w.state.level,h.bond)
      return {...h,hp:Math.min(h.hp,attributes[0]),stats:attributes}
    })
    const revision=db.prepare('SELECT revision FROM users WHERE id=?').pluck().get(user) as number
    const vip=!!db.prepare('SELECT 1 FROM vip WHERE user=? AND expires_ms>?').get(user,now)
    const admin=!!db.prepare("SELECT 1 FROM users WHERE id=? AND role='ADMIN'").get(user)
    const events=db.prepare<[],{xp:number,drops:number}>('SELECT xp,drops FROM events').get()!
    return {heroes,revision,admin,vip,events,progress,upkeep:upkeepStatus(w.state,now),wardQuote:wardQuote(w.state.huntIncome,now),state:w.state,nextXp:required(w.state.level),
      community:legacyView(w),capacity:policy.bag+perks(db,user).bag+w.state.legacy.boxes*b.legacy.boxSlots,wallet:wallet(db,user)}
  }).immediate()
}
