import {dailyXPFactor} from '../shared/progression'
import {randomInt} from 'node:crypto'
import b from '../shared/data/balance-config.json'
import c from '../shared/data/azeroth-catalog.json'
export {b,c}

export type Genes={p:number,purity:number,ivs:number[],nature:number}
export type Soul=Genes & {species:number,name:string,rarity:number,shiny:boolean,band:number,total:number,score:number}
// Saved souls retain their immutable capture data. Display the current catalog name.
export const heroName=(species:number)=>species===-1?c.starter:c.heroes[species].name
export function readSoul(json:string):Soul{
  const data:Soul=JSON.parse(json)
  data.name=heroName(data.species)
  return data
}
export type Hero={id:number,user:number,data:Soul,hp:number,position:number|null,locked:number,version:number,listed:number}
export const band=(value:number)=>b.purityMin.filter(min=>value>=min).length-1
const sum=(values:number[])=>values.reduce((n,v)=>n+v,0)
export type Draw=(max:number)=>number
function weighted(weights:number[]){
  const units=weights.map(w=>Math.round(w*10000))
  const total=sum(units)
  return (draw:Draw)=>{
    let ticket=draw(total)
    for(let i=0;i<units.length;i++)if((ticket-=units[i])<0)return i
    throw Error('Sorteio fora da tabela')
  }
}
const purityRoll=weighted(b.purityWeights)
const awakeningRoll=weighted(b.awakening.map(x=>x.probability))
const spawnRoll=c.zones.map(z=>weighted(z.spawnTable.map(x=>x.weight)))
export function score({p,purity,ivs,nature}:Genes){
  const total=sum(ivs)
  const components=[b.scoreP[p-1],purity/100,total/124,b.scoreNature[nature>=13?2:nature>=10?1:0]]
  const raw=sum(components.map((v,i)=>v*b.scoreWeights[i]))*10
  const elite=p===5&&band(purity)===5&&total>=b.eliteIV&&nature>=13
  return Math.min(elite?10:(Math.round(b.eliteFloor*100)-1)/100,Math.round(raw*100)/100)
}
export function roll(draw:Draw=randomInt):Genes{
  const i=purityRoll(draw),min=b.purityMin[i]*10
  return {p:1+awakeningRoll(draw),
    purity:(min+draw((b.purityMin[i+1]??100.1)*10-min))/10,
    ivs:Array.from({length:4},()=>draw(32)),
    nature:draw(10000)<b.sovereign*10000?13+draw(3):draw(13)}
}
export function soul(species:number,shiny=false,genes=roll()):Soul{
  const def=c.heroes[species]
  return {...genes,species,shiny,name:def.name,rarity:def.rarity,score:score(genes),band:band(genes.purity),total:sum(genes.ivs)}
}
export const starter={...soul(0,false,{p:1,purity:50,ivs:[14,14,14,14],nature:10}),
  name:c.starter,species:-1,score:3.5}

export function stats(d:Soul,level:number){
  const n=c.natures[d.nature]
  return b.base.map((v,i)=>{
    const sign=n.up===i?(n.down<0?b.sovereignBonus:b.natureBonus):n.down===i?-b.natureBonus:0
    return Math.round((v+b.growth[i]*level*b.awakening[d.p-1].growth)*
      (1+d.rarity*b.rarityPower+d.ivs[i]/31*b.ivPower+d.purity/100*b.purityPower)*
      (1+sign)*(d.shiny?1+b.shiny.bonus:1))
  })
}
export function shinyChance(vip:boolean,event:number){
  return Math.min(b.shiny.maxMultiplier,event+(vip?b.shiny.vipBonus:0))/b.shiny.denominator
}
export function encounter(zone:number,level:number,vip:boolean,event:number,draw:Draw=randomInt){
  const table=c.zones[zone].spawnTable
  const species=table[spawnRoll[zone](draw)].hero
  const shiny=draw(b.shiny.denominator*100)<shinyChance(vip,event)*b.shiny.denominator*100
  const scale=b.danger[c.heroes[species].rarity]*(shiny?1+b.shiny.bonus:1)
  const curve=([base,linear,square]:number[])=>Math.round((base+linear*level+square*level**2)*scale)
  const max=curve(b.enemyHP)
  return {species,shiny,hp:max,max,damage:curve(b.enemyAttack)}
}
export function initial(){
  return {zone:0,level:1,xp:0,xpDay:-1,dailyKills:0,kills:0,zoneKills:{} as Record<number,number>,rest:0,cooldown:0,
    enemy:null as ReturnType<typeof encounter>|null,potion:0,orb:0,minRarity:0,threshold:50,
    potions:b.potions.map((_,i)=>i?0:b.startingPotions),orbs:b.orbs.map((_,i)=>i?0:b.startingOrbs),
    templeUntil:0,last:'Caçada iniciada'}
}
export type Hunt=ReturnType<typeof initial>
export type Fighter=Hero & {stats:number[]}
// Optional presentation data, never persisted or used to decide a fight.
export type Impact={target:number,received:number,healed:number,dealt:number,critical?:boolean}
export function fight(s:Hunt,team:Fighter[],impact?:Impact){
  const enemy=s.enemy!
  if(s.cooldown)s.cooldown--
  const front=team.find(h=>h.hp>0)!
  const before=front.hp
  front.hp=Math.max(0,front.hp-Math.max(1,enemy.damage-Math.floor(front.stats[2]*b.defenseScale)))
  const damaged=front.hp
  if(front.hp&&front.hp*100<front.stats[0]*s.threshold&&!s.cooldown&&s.potions[s.potion]){
    s.potions[s.potion]--
    s.cooldown=b.cooldown
    front.hp=Math.min(front.stats[0],front.hp+b.potions[s.potion].heal)
  }
  let attack=0
  for(const h of team)if(h.hp)attack+=Math.round(h.stats[1]*(1+h.stats[3]/b.speedScale))
  if(impact){
    impact.target=front.id
    impact.received=before-damaged
    impact.healed=front.hp-damaged
    impact.dealt=Math.min(enemy.hp,attack)
  }
  if(!attack){
    s.enemy=null
    s.rest=b.respawn
    s.last='Derrota · recuo ao acampamento'
    return false
  }
  enemy.hp=Math.max(0,enemy.hp-attack)
  return enemy.hp===0
}

const baseXP=(level:number)=>b.xpKill[0]+level*b.xpKill[1]
// Interpolate kill counts, then convert to XP at the level being completed.
const thresholds=Array.from({length:b.levelCap+1},(_,level)=>{
  const anchors=b.progression.killsByLevel
  if(level===0||level===b.levelCap)return 0
  const i=anchors.findIndex(([start])=>start>=level)
  const [end,high]=anchors[i]
  if(level===end)return baseXP(level)*high
  const [start,low]=anchors[i-1]
  return Math.round(baseXP(level)*(low+(high-low)*(level-start)/(end-start)))
})
export const required=(level:number)=>thresholds[level]
export const killGold=(level:number)=>b.goldKill[0]+level*b.goldKill[1]
export function awardXP(s:Hunt,team:Fighter[],time:number,multiplier=1){
  const max=c.zones[s.zone].max
  if(s.level>=max)return 0
  const curve=b.progression
  if(s.level>=curve.fatigueLevel){
    const day=Math.floor(time/86400000)
    if(day!==s.xpDay){s.xpDay=day;s.dailyKills=0}
    multiplier*=dailyXPFactor(++s.dailyKills)
  }
  const xp=Math.round(baseXP(s.level)*multiplier*(time<s.templeUntil?1+b.temple.bonus:1))
  s.xp+=xp
  while(s.level<max&&s.xp>=required(s.level)){
    s.xp-=required(s.level++)
    for(const h of team)h.stats=stats(h.data,s.level)
    if(s.level===b.levelCap)s.xp=0
  }
  return xp
}

export function capture(s:Hunt,enemy:ReturnType<typeof encounter>,count:number,capacity:number,event:number,draw:Draw=randomInt){
  const def=c.heroes[enemy.species]
  if(enemy.hp||(!enemy.shiny&&(def.rarity<s.minRarity||draw(1000000)>=b.manifest*event*1000000)))return
  if(count>=capacity)return 'Box cheia'
  if(!s.orbs[s.orb])return 'Sem orbes · '+def.name
  s.orbs[s.orb]--
  if(s.orb!==b.orbs.length-1&&draw(1000000)>=b.orbs[s.orb].chance*b.captureFactor[def.rarity]*1000000)
    return 'Escapou · '+def.name
  return soul(enemy.species,enemy.shiny,roll(draw))
}
