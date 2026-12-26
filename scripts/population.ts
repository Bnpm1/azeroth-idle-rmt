import {attributes,b,c,curve,encounter,gear,initial,mobHealth,receive,strike,type Hero,type Item} from '../server/combat'
import {craftCost,enchant,harvest,instanceLoot,legends,regularLoot,repairCost,wear,xpPerKill,xpRequired} from '../server/rules'
import {auctionFee} from '../server/services/auction-house'
import {missions,type Perks} from '../server/perks'

const e=b.economy,p=b.progression
export const profiles=['F2P','VIP','Whale']
function dayStats(){
  return {issued:0,repair:0,upgrade:0,craft:0,fees:0,epic:0,legend:0,bop:0,lots:0,boes:0,rake:0,raids:0,missions:0}
}
type Day=ReturnType<typeof dayStats>
function player(id:number){
  const race=id%c.races.length
  const h:Hero={id,user:id,name:String(id),race,class:id%c.classes.length,spec:Math.floor(id/c.classes.length)%3,
    state:initial(c.factions[c.races[race].faction].start)}
  return {h,profile:id<210?0:id<270?1:2,items:[] as Item[],credits:id>=270?30000:0,gold:0,dust:0,legends:0,stock:0,
    active:0,ten:0,sixty:0,eighty:0,seconds:0,samples:0,perks:{missions:{}} as Perks}
}
type Player=ReturnType<typeof player>
function collect(u:Player,d:Day,g:ReturnType<typeof gear>,bound=false){
  const {rarity,stats}=g.data
  if(rarity===5){
    if(bound)d.bop++
    else{u.legends++;d.legend++}
  }
  if(rarity===4)d.epic++
  if(u.profile&&u.h.state.level>=10&&rarity<=2){u.dust++;return}
  const item:Item={...g,plus:0,id:0,user:u.h.id,version:0,equipped:u.h.id,bound:1,binding:bound?'BoP':'BoE'}
  const magic=c.classes[u.h.class].specs[u.h.spec].magic
  const score=(v:number[])=>v.reduce((n,x)=>n+x,0)+(magic?v[2]:v[0]+v[1])*2
  const old=u.items.find(i=>i.slot===item.slot)
  if(!old)u.items.push(item)
  else if(score(stats)>score(old.data.stats)*(1+b.upgradePower*old.plus)){
    u.dust+=b.dustYield*old.data.rarity
    u.items[u.items.indexOf(old)]=item
  }else if(!bound&&rarity===4)u.stock++
  else u.dust+=b.dustYield*rarity
}
function improve(u:Player,d:Day){
  const s=u.h.state
  const bill=repairCost(s.repairBill)
  if(s.repairBill&&u.gold>=bill){
    u.gold-=bill;d.repair+=bill;s.repairBill=0;s.durability=e.durability
  }
  let points=Math.max(0,s.level-b.talentStart+1)
  for(const n of [0,2,1]){
    s.talents[n]=Math.min(points,b.talentCaps[n])
    points-=s.talents[n]
  }
  // Rank the offensive stat gain by success probability and cost.
  const magic=c.classes[u.h.class].specs[u.h.spec].magic
  const value=(i:Item)=>{
    const [str,agi,int]=i.data.stats
    const chance=b.upgradeChance[i.plus]
    return (1+(magic?int:str+agi))*chance/b.upgradeGold[i.plus]
  }
  while(u.dust>=b.upgradeDust){
    const options=u.items.filter(i=>i.plus<(u.profile?15:8)&&b.upgradeGold[i.plus]<=u.gold)
    if(!options.length)break
    const i=u.profile?options.reduce((a,x)=>value(a)>value(x)?a:x):options[0]
    const cost=b.upgradeGold[i.plus]
    u.gold-=cost;d.upgrade+=cost;u.dust-=b.upgradeDust
    enchant(i,false)
  }
  s.enchanted=u.items.some(i=>i.plus>=p.minPlus)
}
function challenge(u:Player,d:Day,instances:boolean){
  const s=u.h.state
  const fight=(level:number,raid:boolean)=>{
    const a=attributes(u.h,u.items)
    return encounter([{a,s:{...s,hp:a.hp}}],level,raid).win
  }
  if(instances){
    for(const inst of c.instances){
      if(inst.level>s.level||u.profile!==2&&inst.type==='raid'&&inst.level<Math.floor(s.level/10)*10)continue
      for(let k=0;k<(u.profile?b.vipDailyKeys:b.dailyKeys);k++){
        if(!fight(inst.level,true))break
        s.instanceWins++
        if(inst.type==='raid')d.raids++
        collect(u,d,instanceLoot(inst),true)
      }
    }
  }
  const z=c.zones[s.zone]
  if(z.next.length&&s.level===z.max&&fight(z.max,false))s.zone=z.next[u.h.id%z.next.length]
}
// Sample same-level kills per block. Extrapolate throughput only to the next
// level, fatigue threshold or session boundary, whichever occurs first.
function farm(u:Player,d:Day,start:number,seconds:number,online:boolean){
  const s=u.h.state
  let time=start
  const end=start+seconds
  const equipped=online?u.items:u.items.slice()
  while(time<end){
    const a=attributes(u.h,equipped),level=s.level
    const f={a,s:{...s,hp:a.hp}}
    let ticks=0,kills=0
    for(let n=0;n<12;n++){
      const max=mobHealth(level)
      let hp=max
      while(hp>0&&f.s.hp>0){
        hp-=strike(f,f,hp/max)
        ticks++
        if(hp>0)receive(f,curve(b.mobAttack,level))
      }
      if(hp<=0)kills++
      if(!f.s.hp){ticks+=b.respawn;f.s.hp=a.hp}
      else f.s.hp=Math.min(a.hp,f.s.hp+a.hp*b.regen)
    }
    if(!kills)break

    const pace=ticks/kills+(u.profile?0:e.delay)
    const xp=level<c.zones[s.zone].max?xpPerKill(s,a.gearScore,a.xp):0
    const need=xp?Math.ceil((xpRequired(level)-s.xp)/xp):Infinity
    const count=Math.min(need,Math.floor((end-time)/pace),s.dailyKills<p.fullKills?p.fullKills-s.dailyKills:Infinity)
    if(count<=0)break
    u.seconds+=count*ticks/kills;u.samples+=count
    time+=count*pace
    s.dailyKills+=count
    wear(s,level,Math.floor((s.kills%e.wearEvery+count)/e.wearEvery))
    s.kills+=count
    const income=curve(b.goldKill,level)*count
    u.gold+=income;d.issued+=income
    legends(s,level,count,i=>collect(u,d,i))
    // Geometric waiting times skip unsuccessful independent loot trials.
    const logMiss=Math.log1p(-b.dropRate*(1-b.mountRate))
    const skip=()=>1+Math.floor(Math.log1p(-Math.random())/logMiss)
    for(let k=skip();k<=count;k+=skip()){
      const item=regularLoot(level)
      if(item)collect(u,d,item)
      else if(u.profile)u.dust++
      else{u.gold+=b.scrapGold;d.issued+=b.scrapGold}
    }
    s.xp+=xp*count
    if(need===count){
      s.xp-=xpRequired(level)
      s.level++
      if(s.level===10)u.ten=(u.active+(online?time-start:0))/60
      if(s.level===60)u.sixty=time/86400
      if(s.level===80)u.eighty=time/86400
    }
    if(online){improve(u,d);challenge(u,d,false)}
  }
  if(online)u.active+=seconds
}
function market(users:Player[],d:Day,day:number){
  for(const buyer of users.slice(270)){
    const seller=users[(buyer.h.id+day*30)%210]
    const bidder=users[(seller.h.id+1)%210]
    const lot=10000
    const pay=(price:number)=>{
      if(buyer.credits<price)return false
      const fee=auctionFee(price,true,false)
      buyer.credits-=price;seller.credits+=price-fee;d.rake+=fee
      return true
    }
    if(seller.gold>=lot&&pay(b.demo.lotPrice)){
      seller.gold-=lot;buyer.gold+=lot;d.lots++
    }
    if(seller.stock&&pay(e.bounds.epic[0])){seller.stock--;buyer.stock++;d.boes++}
    if(buyer.stock&&bidder.gold>=lot){
      const fee=auctionFee(lot,false,true)
      buyer.stock--;bidder.gold-=lot;buyer.gold+=lot-fee;d.fees+=fee
      bidder.dust+=b.dustYield*4
    }
  }
}
function benchmark(raid:boolean,ready:boolean){
  let wins=0
  const levels=raid?c.instances.filter(x=>x.type==='raid').map(x=>x.level):c.zones.map(x=>x.max)
  for(let n=0;n<540;n++){
    const level=levels[n%levels.length]
    const team=Array.from({length:raid?5:1},(_,j)=>{
      const {h,items}=player(n+j)
      if(raid){h.class=[0,1,2,3,6][j];h.spec=j===0?2:0}
      h.state.level=level
      for(let slot=0;slot<(ready?c.slots.length:3);slot++){
        items.push({...gear(level,ready?4:1),slot,id:slot,user:1,bound:1,binding:'BoP',version:0,equipped:1,plus:ready?10:0})
      }
      const a=attributes(h,items)
      return {a,s:{...h.state,hp:a.hp}}
    })
    wins+=Number(encounter(team,level,raid).win)
  }
  return wins/540
}
export type Spending=Pick<Day,'repair'|'craft'|'upgrade'|'fees'>
export function spending(days:Day[]):Spending{
  const totals={repair:0,craft:0,upgrade:0,fees:0}
  for(const d of days){
    for(const key of Object.keys(totals) as (keyof Spending)[])totals[key]+=d[key]
  }
  return totals
}
export const burned=(d:Spending)=>d.repair+d.craft+d.upgrade+d.fees
const sum=(a:number[])=>a.reduce((n,x)=>n+x,0)
const mean=(a:number[])=>sum(a)/a.length
export function simulate(seed=b.simulation.seed){
  const original=Math.random
  Math.random=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296)
  try{
    const users=Array.from({length:300},(_,i)=>player(i))
    const days=Array.from({length:30},(_,day)=>{
      const d=dayStats()
      for(const u of users){
        const s=u.h.state
        s.dailyKills=0
        const sessions=u.profile===2?24:2
        for(let i=0;i<sessions;i++){
          const start=day*86400+i*86400/sessions
          improve(u,d);challenge(u,d,i===0)
          const active=day===0&&i===0&&sessions===2?5400:3600
          farm(u,d,start,active,true)
          const offline=Math.min(86400/sessions-active,3600*(u.profile?b.offlineHours.vip:b.offlineHours.free))
          if(offline)farm(u,d,start+active,offline,false)
          improve(u,d)
          const units=Math.min(Math.floor(harvest(offline+active)/b.herbCost),Math.floor(u.gold/e.craft))
          u.gold-=craftCost(units);d.craft+=craftCost(units)
        }
        if(u.profile)for(const m of missions(u.perks,day*86400000)){
          u.perks.missions[m.key]=m.count+s.dailyKills
          d.missions+=m.targets.filter(t=>t>m.count&&t<=m.count+s.dailyKills).length
        }
      }
      market(users,d,day)
      return d
    })
    if(sum(users.map(u=>u.credits))+sum(days.map(d=>d.rake))!==30*30000)throw Error("Créditos não conciliados")
    if(sum(users.map(u=>u.gold))!==sum(days.map(d=>d.issued-burned(d))))throw Error('Ouro não conciliado')
    const late=days.slice(14)
    const groups=profiles.map((name,i)=>{
      const group=users.filter(u=>u.profile===i)
      return {name,n:group.length,ten:mean(group.map(u=>u.ten||43200)),sixty:mean(group.map(u=>u.sixty||30)),
        late:mean(group.map(u=>u.sixty?(u.eighty||30)-u.sixty:30)),complete:group.filter(u=>u.eighty).length,
        levels:group.reduce<Record<number,number>>((m,u)=>{const l=u.h.state.level;m[l]=(m[l]??0)+1;return m},{})}
    })
    const metrics={ten:mean(users.map(u=>u.ten||43200)),free:groups[0].sixty,vip:groups[1].sixty,
      late:mean(users.map(u=>u.sixty?(u.eighty||30)-u.sixty:30)),
      lateFree:groups[0].late,lateVip:groups[1].late,lateWhale:groups[2].late,
      ttk:sum(users.map(u=>u.seconds))/sum(users.map(u=>u.samples)),
      zoneLow:benchmark(false,false),zoneHigh:benchmark(false,true),raidLow:benchmark(true,false),raidHigh:benchmark(true,true),
      gold:sum(late.map(d=>d.issued))/sum(late.map(burned)),base:b.legendRate,
      fraction:users.filter(u=>u.legends).length/users.length,complete:groups.reduce((n,g)=>n+g.complete,0)}
    return {days,groups,metrics}
  }finally{Math.random=original}
}
