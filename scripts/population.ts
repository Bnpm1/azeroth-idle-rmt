import {dailyXPFactor} from '../shared/progression'
import {awardXP,b,c,capture,encounter,fight,initial,killGold,starter,stats,type Soul,type Fighter} from '../server/combat'
import cfg from './phase5-scenario.json'

export type Prices={potions:number[],orbs:number[],temple:number}
export const live:Prices={potions:b.potions.map(x=>x.cost),orbs:b.orbs.map(x=>x.cost),temple:b.temple.fee}
export function counters(){
  return {gold:0,potions:0,orbs:0,temple:0,kills:0,wipes:0,used:0,attempts:0,drops:0,eligible:0,rituals:0,
    transfer:0,empty:0,full:0,ticks:0,lots:0,bonusXP:0,xp:0,combat:0}
}
export type Row=ReturnType<typeof counters>
export function add(a:Row,d:Row){
  for(const k of Object.keys(a) as (keyof Row)[])a[k]+=d[k]
  return a
}
export const spent=(d:Row)=>d.potions+d.orbs+d.temple
export function stream(seed:number){
  return (max:number)=>{
    seed=(seed+0x6d2b79f5)|0
    let x=Math.imul(seed^seed>>>15,1|seed)
    x^=x+Math.imul(x^x>>>7,61|x)
    return Math.floor(((x^x>>>14)>>>0)*max/4294967296)
  }
}
// A session may end hours before the server starts crediting offline combat.
// Buy only at the visit, and only if the stack can cover the first credited tick.
export function ritualPlan(visit:number,firstTick:number,expires:number){
  const start=Math.max(visit,expires)
  const duration=b.temple.hours*3600000
  const count=Math.max(0,Math.floor((firstTick-start)/duration)+1)
  return {start,duration,count:start+count*duration<=visit+b.temple.maxHours*3600000?count:0}
}
type Profile=typeof cfg.profiles[number]
function player(profile:Profile,seed:number,prices:Prices,disableTemple:boolean,teamLimit:number){
  const s=initial(),draw=stream(seed),loot=stream(seed^0x792183d)
  let serial=0
  function recruit(data:Soul):Fighter{
    const attributes=stats(data,s.level)
    return {data,stats:attributes,hp:attributes[0],id:++serial,user:seed,locked:0,listed:0,version:0,position:null}
  }
  const info={profile:profile.name,ten:0,sixty:0,eighty:0,firstSet:0,firstCost:0,firstRitual:0,firstLevel:0,gold:0,
    credits:profile.name==='Whale'?cfg.whaleCredits:0,level:1}
  const box=[recruit(starter)]
  let team=box.slice(),route=0
  const power=(f:Fighter)=>f.stats[1]*(1+f.stats[3]/b.speedScale)*Math.sqrt(f.stats[0])
  function manage(time:number,d:Row,combatStart:number){
    if(!s.rest){
      for(const f of box)f.stats=stats(f.data,s.level)
      box.sort((a,b)=>power(b)-power(a))
      const best=box.slice(0,teamLimit)
      if(best.some(f=>f.hp))team=best
    }
    const t=b.temple
    let sacrifices=0
    for(let i=box.length-1;i>=0;i--){
      const f=box[i]
      if(team.includes(f)||f.data.species<0||f.data.shiny)continue
      if(f.data.score>=t.minScore)sacrifices++
      else box.splice(i,1)
    }
    if(sacrifices>=t.count&&!info.firstSet){
      info.firstSet=time
      info.firstCost=info.gold
    }
    const {start,duration,count}=ritualPlan(time*1000,(combatStart+1)*1000,s.templeUntil)
    const canPay=sacrifices>=count*t.count&&info.gold>=prices.temple*count
    const rituals=!disableTemple&&s.level<b.levelCap&&canPay?count:0
    for(let ritual=0;ritual<rituals;ritual++){
      for(let i=box.length-1,left=t.count;left&&i>=0;i--){
        const f=box[i]
        if(!team.includes(f)&&!f.data.shiny&&f.data.score>=t.minScore){
          box.splice(i,1)
          left--
        }
      }
      if(!info.firstRitual){info.firstRitual=time;info.firstLevel=s.level}
      d.temple+=prices.temple
      d.rituals++
      info.gold-=prices.temple
      s.templeUntil=start+(ritual+1)*duration
    }
    if(!s.rest&&s.level===c.zones[s.zone].max&&route+1<cfg.route.length){
      s.zone=cfg.route[++route]
      s.enemy=null
    }
    // Keep a small reserve of ritual candidates for the next visit.
    for(let i=box.length-1;i>=0&&box.length>30;i--){
      if(!team.includes(box[i])&&!box[i].data.shiny&&box[i].data.species>=0)box.splice(i,1)
    }
  }
  function visit(time:number,duration:number,d:Row,decision=time){
    manage(decision,d,time)
    s.threshold=70
    s.potion=b.potions.filter(v=>v.min<=s.level).length-1
    s.orb=s.level<20?0:s.level<50?1:s.level<76?2:profile.orb
    for(const kind of ['potions','orbs'] as const){
      const potion=kind==='potions',i=potion?s.potion:s.orb,cost=prices[kind][i]
      const target=Math.ceil(duration*(potion?cfg.potionStockPerHour:cfg.orbStockPerHour)/3600)
      const quantity=Math.min(Math.max(0,target-s[kind][i]),Math.floor(info.gold/cost))
      d[kind]+=quantity*cost
      info.gold-=quantity*cost
      s[kind][i]+=quantity
    }
    d.ticks+=duration
    const stock=s.potions[s.potion],orbs=s.orbs[s.orb]
    for(let t=time+1;t<=time+duration;t++){
      if(s.rest){
        if(!--s.rest){
          for(const h of team)h.hp=h.stats[0]
          s.cooldown=0
        }
        continue
      }
      d.combat++
      if(!s.potions[s.potion])d.empty++
      const enemy=s.enemy??=encounter(s.zone,s.level,profile.vip,1,draw)
      if(!fight(s,team)){
        if(s.rest)d.wipes++
        continue
      }
      s.enemy=null
      d.kills++
      const gold=killGold(s.level)
      info.gold+=gold
      d.gold+=gold
      if(s.level<b.levelCap){
        const base=b.xpKill[0]+s.level*b.xpKill[1]
        const gain=awardXP(s,team,t*1000)
        d.xp+=gain
        if(gain>0&&t*1000<s.templeUntil)d.bonusXP+=gain-Math.round(base*dailyXPFactor(s.dailyKills))
        if(!info.ten&&s.level>=10)info.ten=t
        if(!info.sixty&&s.level>=60)info.sixty=t
        if(s.level===b.levelCap)info.eighty=t
      }
      const data=capture(s,enemy,box.length,b.economy.bag,1,loot)
      if(data==='Box cheia')d.full++
      if(data&&typeof data!=='string'){
        d.drops++
        if(data.score>=b.temple.minScore)d.eligible++
        box.push(recruit(data))
      }
    }
    d.used+=stock-s.potions[s.potion]
    d.attempts+=orbs-s.orbs[s.orb]
    info.level=s.level
  }
  function day(index:number){
    const d=counters()
    for(let half=0;half<2;half++){
      const start=index*86400+half*43200
      const active=Math.min(43200,(index===0&&!half?Math.max(profile.activeMinutes,90):profile.activeMinutes)*60)
      const offline=Math.min(43200-active,(profile.vip?b.offlineHours.vip:b.offlineHours.free)*3600)
      for(let t=0;t<active;t+=cfg.visitMinutes*60)visit(start+t,Math.min(cfg.visitMinutes*60,active-t),d)
      if(offline)visit(start+43200-offline,offline,d,start+active)
    }
    return d
  }
  return {info,day,days:[] as Row[]}
}
export function simulate(group:number,prices:Prices,seed=cfg.seed,disableTemple=false,daysToRun=cfg.days,teamLimit=b.teamLimit){
  let id=group*cfg.profiles.reduce((n,p)=>n+p.size,0)
  const players=cfg.profiles.flatMap(p=>Array.from({length:p.size},()=>player(p,seed+id++,prices,disableTemple,teamLimit)))
  const sellers=players.filter(p=>p.info.profile==='F2P'),buyer=players.at(-1)!
  let balance=0
  for(let day=0;day<daysToRun;day++){
    for(const p of players)p.days.push(p.day(day))
    const seller=sellers[day%sellers.length]
    if(seller.info.gold>=cfg.lot&&buyer.info.credits>=b.demo.lotPrice){
      buyer.info.credits-=b.demo.lotPrice
      buyer.info.gold+=cfg.lot
      seller.info.gold-=cfg.lot
      buyer.days[day].transfer+=cfg.lot
      seller.days[day].transfer-=cfg.lot
      buyer.days[day].lots++
    }
    for(const p of players){
      const d=p.days[day]
      balance+=d.gold-spent(d)
      if(p.info.gold<0)throw Error('Saldo negativo')
    }
    if(balance!==players.reduce((n,p)=>n+p.info.gold,0))throw Error('Divergência de ouro')
  }
  return players.map(({info,days})=>({...info,days}))
}
export type Result=ReturnType<typeof simulate>[number]
