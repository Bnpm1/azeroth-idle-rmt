import {legacyFlows,legacyPolicy,spending} from './legacy-policy'
import {autoRelease,b,c,capture,encounter,fight,initial,initialHero,killGold,stats,awardXP,trainingCost,zoneBand,type Fighter,type Soul} from '../server/combat'
import {expeditionUpkeep} from '../shared/upkeep'
import {wardQuote,recordHuntGold} from '../shared/ward'
import {auctionFee} from '../server/services/auction-house'
import {stream} from './population'
import cfg from './phase5-scenario.json'

export const profiles=cfg.profiles
const slots=(n:number)=>Array<number>(n).fill(0)
// One counter per rarity and score in hundredths. Subsets overlap.
export function distribution(){
  const scores=()=>slots(c.rarities.length*1001)
  return {bins:scores(),p5:scores(),astral:scores(),both:scores(),zones:slots(c.zones.length*c.rarities.length)}
}
type Distribution=ReturnType<typeof distribution>
export function daily(){
  return {...legacyFlows(),gold:0,chests:0,potions:slots(6),orbs:slots(4),train:0,upkeep:0,temple:0,fees:0,trades:0,net:0,rmt:0,rake:0,
    kills:0,wipes:0,used:0,attempts:0,captures:0,food:0,p34:0,elite:0,invalid:0,rituals:0,wards:0,wardGold:0,
    released:0,bands:slots(6),seen:slots(3),rare:slots(3),p5:0,hist:slots(11),rarityScores:slots(c.rarities.length*11),astralHist:slots(11),aboveFive:0,ticks:0,buffed:0,levels:0,
    zoneKills:slots(5),zoneWipes:slots(5),zones:slots(c.zones.length),full:0}
}
export type Day=ReturnType<typeof daily>
export const sum=(a:number[])=>a.reduce((v,n)=>v+n,0)
export const supplies=(d:Day)=>sum(d.potions)+sum(d.orbs)
export const burn=(d:Day)=>supplies(d)+d.train+d.temple+d.fees+(d.upkeep??0)+(d.bond===undefined?0:spending(d))
export function total(rows:Day[]){
  const out=daily()
  for(const row of rows)for(const key of Object.keys(out) as (keyof Day)[]){
    const field=out[key]
    if(typeof field==='number')Object.assign(out,{[key]:field+Number(row[key]??0)})
    else (row[key] as number[]).forEach((v,i)=>field[i]+=v)
  }
  return out
}
const route=[[0,1],[2,3,17],[4,5],[6,16],[7],[8,9],[10],[11],[12,13,18],[14],[15,19,20,21],[22]]
function player(profile:typeof profiles[number],id:number,counts:Distribution,baseSeed:number,usesWard:boolean,guild:{created:boolean,gold:number}){
  const seed=baseSeed+id,draw=stream(seed),loot=stream(seed^0x792183d)
  const legacy=legacyPolicy(seed,id,guild)
  const initialZones=route[0]
  const s=initial(),vip=profile.vip,whale=profile.name==='Whale'
  s.releaseBelow=b.temple.minScore
  s.zone=initialZones[id%initialZones.length]
  const info={id,profile:profile.name,gold:0,credits:whale?cfg.whaleCredits:0,held:0,heroic:0,end:0,cap:0}
  const days:Day[]=[]
  let serial=0,stage=0,boostUntil=0,lastWipe=-Infinity
  function recruit(data:Soul):Fighter{
    const attributes=stats(data,s.level)
    return {data,stats:attributes,hp:attributes[0],id:++serial,user:id,locked:Number(!!data.recruit),listed:0,version:0,position:null}
  }
  const box=[recruit(initialHero(c.starterChoices[id%3],draw))]
  let team=box.slice()
  const collection=new Set<number>()
  const power=(h:Fighter)=>h.stats[1]*(1+h.stats[3]/b.speedScale)*Math.sqrt(h.stats[0])
  const free=(h:Fighter)=>!h.locked&&!team.includes(h)
  const duplicate=(h:Fighter)=>free(h)&&collection.has(h.data.species)
  const eligible=(h:Fighter)=>duplicate(h)&&h.data.score>=b.temple.minScore&&!h.data.shiny&&h.data.p<5&&h.data.rarity<4
  function manage(now:number,start:number,d:Day){
    if(!s.rest){
      for(const f of box)f.stats=stats(f.data,s.level,f.bond)
      box.sort((a,b)=>power(b)-power(a))
      const best=box.slice(0,b.teamLimit)
      if(best.some(h=>h.hp))team=best
      const next=route[stage+1]
      if(now-lastWipe>=30&&stage===1&&id%3===2&&s.zone!==17&&s.level>=15&&s.level<20){s.zone=17;s.enemy=null}
      if(next&&s.level>=c.zones[s.zone].max&&now-lastWipe>=30){
        const z=next[id%next.length]===17&&s.level<15?2:next[id%next.length]
        if(c.zones[z].min<=s.level){
          stage++;s.zone=z;s.enemy=null
          if(!info.heroic&&c.zones[z].min>=68)info.heroic=now
          if(!info.end&&c.zones[z].min>=76)info.end=now
        }
      }
    }
    collection.clear()
    for(const h of box)collection.add(h.data.species)
    const unique=new Set<number>()
    const pool:Fighter[]=[]
    let sale=0,rare=0
    for(let i=0;i<box.length;i++){
      const f=box[i],h=f.data
      if(!unique.has(h.species)){unique.add(h.species);continue}
      if(!free(f))continue
      if(eligible(f)&&pool.length<70){pool.push(f);continue}
      if((h.shiny||h.p===5||h.rarity>=4)&&rare++<100)continue
      if(h.p>=3&&sale++<12)continue
      box.splice(i--,1)
    }
    const t=b.temple
    // Four out of five complete cohorts opt in. Only renew during an active visit.
    if(s.level===b.levelCap){
      const ward=t.ward,{fee}=wardQuote(s.huntIncome,now*1000)
      if(usesWard&&now===start&&s.wardUntil<=now*1000&&pool.length>=t.count&&info.gold>=fee){
        for(const h of pool.splice(-t.count))box.splice(box.indexOf(h),1)
        s.wardUntil=now*1000+ward.hours*3600000
        d.wards++;d.rituals++;d.temple+=fee;d.wardGold+=fee;info.gold-=fee
      }
      return
    }
    const desired=Math.min(now+t.maxHours*3600,start+(vip?12:1)*3600)
    while(pool.length>=t.count&&info.gold>=t.fee&&s.templeUntil<desired*1000){
      const until=Math.max(now*1000,s.templeUntil)+t.hours*3600000
      if(until>(now+t.maxHours*3600)*1000)break
      for(const h of pool.splice(-t.count))box.splice(box.indexOf(h),1)
      s.templeUntil=until;d.rituals++;d.temple+=t.fee;info.gold-=t.fee
    }
  }
  function visit(now:number,start:number,duration:number,d:Day){
    manage(now,start,d)
    s.threshold=70
    s.potion=b.potions.filter(v=>v.min<=s.level).length-1
    s.orb=s.level<20?0:s.level<50?1:s.level<76?2:profile.orb
    for(const kind of ['potions','orbs'] as const){
      const pot=kind==='potions',i=pot?s.potion:s.orb,cost=b[kind][i].cost
      const target=Math.ceil(duration*(pot?1/b.cooldown:b.manifest))
      const quantity=Math.min(Math.max(0,target-s[kind][i]),Math.floor(info.gold/cost))
      d[kind][i]+=quantity*cost
      info.gold-=quantity*cost
      s[kind][i]+=quantity
    }
    const fee=trainingCost(s.level)
    if(s.trainedUntil<=now*1000&&info.gold>=fee){
      s.trainedUntil=(now+3600*b.training.hours)*1000;info.gold-=fee;d.train+=fee
    }
    const killsBefore=d.kills
    const stock=s.potions[s.potion],orbs=s.orbs[s.orb],band=zoneBand(s.zone)
    for(let t=start+1;t<=start+duration;t++){
      if(s.rest){
        if(!--s.rest){for(const h of team)h.hp=h.stats[0];s.cooldown=0}
        continue
      }
      if(s.level<b.levelCap){d.ticks++;if(t*1000<s.templeUntil)d.buffed++}
      if(!s.enemy){
        const e=s.enemy=encounter(s.zone,s.level,vip,1,draw)
        const rarity=c.heroes[e.species].rarity
        if(rarity>=4)d.seen[rarity-4]++
        if(e.shiny)d.seen[2]++
      }
      const enemy=s.enemy
      if(!fight(s,team,undefined,t*1000)){
        if(s.rest){d.wipes++;d.zoneWipes[band]++;lastWipe=t}
        continue
      }
      s.enemy=null
      d.kills++;d.zoneKills[band]++;d.zones[s.zone]++
      const gold=killGold(s.level)
      recordHuntGold(s.huntIncome,t*1000,gold)
      const upkeep=expeditionUpkeep(s,s.level,gold)
      d.upkeep+=upkeep;d.gold+=gold;info.gold+=gold-upkeep
      if(s.level<b.levelCap){
        awardXP(s,team,t*1000,t<boostUntil?1+b.economy.boost:1)
        if(s.level===b.levelCap)info.cap=t
      }
      const h=capture(s,enemy,box.length,legacy.capacity(),1,loot)
      if(h==='Box cheia')d.full++
      if(!h||typeof h==='string')continue
      if(h.shiny?h.score<6||h.score>10:h.score<0||h.score>6)throw Error('Nota fora da faixa da variante')
      const cell=h.rarity*1001+Math.round(h.score*100)
      counts.bins[cell]++
      counts.zones[s.zone*c.rarities.length+h.rarity]++
      if(h.p===5)counts.p5[cell]++
      if(h.shiny)counts.astral[cell]++
      if(h.p===5&&h.shiny)counts.both[cell]++
      d.captures++;d.hist[Math.floor(h.score)]++
      d.rarityScores[h.rarity*11+Math.floor(h.score)]++
      if(h.shiny)d.astralHist[Math.floor(h.score)]++
      else if(h.score>5)d.aboveFive++
      if(!h.shiny&&h.score>=b.temple.minScore){d.food++;if(h.p===3||h.p===4)d.p34++}
      if(h.score>=9.5){d.elite++;if(h.p!==5)throw Error('Elite sem P5')}
      if(h.rarity>=3&&c.zones[s.zone].min<=20)d.invalid++
      if(h.rarity>=4)d.rare[h.rarity-4]++
      if(h.shiny)d.rare[2]++
      if(h.p===5)d.p5++
      d.bands[h.band]++
      if(autoRelease(h,s.releaseBelow,collection.has(h.species))){d.released++;continue}
      collection.add(h.species)
      box.push(recruit(h))
    }
    for(const f of team)f.battles=(f.battles??0)+d.kills-killsBefore
    d.used+=stock-s.potions[s.potion];d.attempts+=orbs-s.orbs[s.orb]
  }
  function day(index:number){
    const d=daily()
    days.push(d)
    info.credits+=info.held;info.held=0
    // Claim unlocked free and premium pass rewards at the next login.
    const tiers=Math.min(b.economy.freeGems.length,Math.floor(sum(days.map(x=>x.kills))/b.economy.pointsPerTier))
    for(;claimed<tiers;claimed++){
      for(const path of vip?[b.economy.freeRewards,b.economy.premiumRewards]:[b.economy.freeRewards]){
        if(path[claimed%5]==='boost')boostUntil=Math.max(boostUntil,index*86400)+b.economy.boostMinutes*60
        if(path[claimed%5]==='chest'){d.chests+=b.economy.chestGold;d.gold+=b.economy.chestGold;info.gold+=b.economy.chestGold}
      }
    }
    if(s.level===b.levelCap)legacy.visit(index,info,team,s.endgameGold,d)
    for(let half=0;half<2;half++){
      const start=index*86400+half*43200
      const active=profile.activeMinutes*60
      const offline=Math.min(43200-active,(vip?b.offlineHours.vip:b.offlineHours.free)*3600)
      for(let t=0;t<active;t+=900)visit(start+t,start+t,Math.min(900,active-t),d)
      if(offline)visit(start+active,start+43200-offline,offline,d)
    }
    d.levels=s.level
    return d
  }
  let claimed=0
  return {info,days,day,box,capacity:legacy.capacity,eligible,free,recruit,vip,s}
}
type Player=ReturnType<typeof player>
function trade(a:Player,buyer:Player,f:Fighter,price:number,rmt=false){
  const seller=a.info,buy=buyer.info,d=a.days.at(-1)!,other=buyer.days.at(-1)!
  if(!a.free(f)||buyer.box.length>=buyer.capacity()||a===buyer)return
  const fee=auctionFee(price,rmt,a.vip)
  if(rmt){
    if(buy.credits<price)return
    buy.credits-=price;seller.held+=price-fee;d.rake+=fee;d.rmt++
  }else{
    if(buy.gold<price)return
    buy.gold-=price;seller.gold+=price-fee;d.fees+=fee;d.trades++;d.net+=price;other.net-=price
  }
  a.box.splice(a.box.indexOf(f),1)
  buyer.box.push({...buyer.recruit(f.data),hp:f.hp})
}
export function cohort(group:number,days=30,counts=distribution(),baseSeed=cfg.seed,usesWard=group%5!==4){
  const guild={created:false,gold:0}
  let id=group*10
  const players=profiles.flatMap(p=>Array.from({length:p.size},()=>player(p,id++,counts,baseSeed,usesWard,guild)))
  const whale=players.at(-1)!
  for(let day=0;day<days;day++){
    for(const p of players)p.day(day)
    for(const p of players.slice(0,-1)){
      const special=p.box.find(f=>p.free(f)&&(f.data.shiny||f.data.p===5||f.data.rarity>=4))
      if(special)trade(p,whale,special,500,true)
      const buyer=players[7+day%2]
      if(!p.vip&&buyer.s.level<b.levelCap){
        for(const h of p.box.filter(h=>p.eligible(h)&&p.box.some(x=>x!==h&&x.data.species===h.data.species)).slice(-3))trade(p,buyer,h,500)
      }
      if(p.vip){
        for(const h of p.box.filter(h=>p.free(h)&&[3,4].includes(h.data.p)&&!h.data.shiny).slice(-3))
          trade(p,whale,h,h.data.score>=b.temple.minScore?1000:350)
      }
    }
    for(const p of players){
      const d=p.days[day]
      if(p.info.gold<0||p.info.gold!==sum(p.days.map(r=>r.gold+r.net-burn(r))))throw Error('Saldo de ouro')
      if(d.invalid||d.captures>d.attempts||d.attempts>d.kills)throw Error('Captura inválida')
    }
    if(sum(players.map(p=>p.info.credits+p.info.held+sum(p.days.map(d=>d.rake))))!==cfg.whaleCredits)throw Error('Escrow')
  }
  return players.map(({info,days})=>({...info,days}))
}
export type Result7=ReturnType<typeof cohort>[number]
