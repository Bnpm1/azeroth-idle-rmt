import type {MountStyle} from '../shared/map'
import {dailyXPFactor} from '../shared/progression'
import {randomInt} from 'node:crypto'
import b from '../shared/data/balance-config.json'
import c from '../shared/data/azeroth-catalog.json'
export {b,c}

export type Genes={p:number,purity:number,ivs:number[],nature:number}
export type Soul=Genes & {recruit?:boolean,species:number,name:string,rarity:number,shiny:boolean,band:number,total:number,score:number}
// Saved souls retain their immutable capture data. Display the current catalog name.
export const heroName=(species:number)=>species===-1?c.starter:c.heroes[species].name
export function readSoul(json:string):Soul{
  const data:Soul=JSON.parse(json)
  data.name=heroName(data.species)
  if(data.species>=0&&!data.recruit)data.score=score(data)
  return data
}
export type Hero={bond?:number,battles?:number,id:number,user:number,data:Soul,hp:number,position:number|null,locked:number,version:number,listed:number}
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
let purityRoll=weighted(b.purityWeights),advancedRoll=weighted(b.purityAdvanced)
const awakeningRoll=weighted(b.awakening.map(x=>x.probability))
const spawnRoll=c.zones.map(z=>weighted(z.spawnTable.map(x=>x.weight)))
// Both axes use hundredths so a historical roll has a deterministic new grade.
export function grade(base:number,astral:boolean){
  const points=astral?b.scoreCurves.astral:b.scoreCurves.normal
  const x=Math.round(base*100)
  for(let i=1;i<points.length;i++){
    const [end,top]=points[i]
    if(x<=end){
      const [start,bottom]=points[i-1]
      return Math.round(bottom+(x-start)*(top-bottom)/(end-start))/100
    }
  }
  throw Error('Nota base fora da curva')
}
function baseScore({p,purity,ivs,nature}:Genes,astral=false){
  const weights=astral?b.astralScoreWeights:b.scoreWeights
  const total=sum(ivs)
  const components=[b.scoreP[p-1],purity/100,total/124,b.scoreNature[nature>=13?2:nature>=10?1:0]]
  const raw=sum(components.map((v,i)=>v*weights[i]))*10
  const elite=p===5&&band(purity)===5&&total>=b.eliteIV&&nature>=13
  return Math.min(elite?10:(Math.round(b.eliteFloor*100)-1)/100,Math.round(raw*100)/100)
}
export function score(genes:Genes & {shiny?:boolean},astral=genes.shiny??false){
  return grade(baseScore(genes,astral),astral)
}
function samplePurity(i:number,min:number,draw:Draw,advanced:boolean){
  const range=Math.round((b.purityMin[i+1]??100.1)*10-min)
  const x=draw(range)
  return (min+(advanced&&(i===3||i===4)&&b.purityPowerCurve!==1?Math.floor(range*(x/range)**b.purityPowerCurve):x))/10
}
export function roll(draw:Draw=randomInt):Genes{
  // Both distributions sum to 100. Keep the same RNG order for historical replays.
  const ticket=draw(1000000)
  const p=1+awakeningRoll(draw)
  const i=(p>=3?advancedRoll:purityRoll)(()=>ticket),min=b.purityMin[i]*10
  return {p,
    purity:samplePurity(i,min,draw,p>=3),
    ivs:Array.from({length:4},()=>draw(32)),
    nature:draw(10000)<b.sovereign*10000?13+draw(3):draw(13)}
}
export function soul(species:number,shiny=false,genes=roll()):Soul{
  const def=c.heroes[species]
  return {...genes,species,shiny,name:def.name,rarity:def.rarity,score:score(genes,shiny),band:band(genes.purity),total:sum(genes.ivs)}
}
export const starter={...soul(0,false,{p:1,purity:50,ivs:[14,14,14,14],nature:10}),
  name:c.starter,species:-1,score:3.5}

// Draw the target in hundredths first. The higher of two uniform draws
// biases the average toward 2.30 without allowing scores outside the interval.
export function initialHero(id:number,draw:Draw=randomInt):Soul{
  if(!c.starterChoices.includes(id))throw Error('Herói inicial inválido')
  const {min,max,p}=b.starterScore
  const span=max-min+1
  const target=(min+Math.max(draw(span),draw(span)))/100
  const baseTarget=Array.from({length:1001},(_,i)=>i/100).find(x=>grade(x,false)===target)
  if(baseTarget===undefined)throw Error('Faixa inicial incompatível com a curva')
  const compatible=c.natures.slice(0,13).map((_,nature)=>nature).filter(nature=>score({p,purity:0,ivs:[0],nature})<=target)
  const nature=compatible[draw(compatible.length)]
  // The score is linear in purity. Solve it at the game's 0.1% precision.
  const candidates:Genes[]=[]
  for(let total=0;total<=124;total++){
    const genes={p,purity:0,ivs:[total],nature}
    const purity=Math.round((baseTarget-baseScore(genes))*100/b.scoreWeights[1])
    for(let offset=-2;offset<=2;offset++){
      genes.purity=(purity+offset)/10
      if(genes.purity>=0&&genes.purity<=100&&score(genes)===target){
        candidates.push(genes)
        break
      }
    }
  }
  if(!candidates.length)throw Error('Faixa inicial incompatível com a nota')
  const genes=candidates[draw(candidates.length)]
  let remaining=genes.ivs[0]
  genes.ivs=[]
  for(let left=3;left>=0;left--){
    const low=Math.max(0,remaining-left*31)
    const value=low+draw(Math.min(31,remaining)-low+1)
    genes.ivs.splice(draw(genes.ivs.length+1),0,value)
    remaining-=value
  }
  return {...soul(id,false,genes),recruit:true}
}

export function stats(d:Soul,level:number,bond=0){
  const n=c.natures[d.nature]
  return b.base.map((v,i)=>{
    const sign=n.up===i?(n.down<0?b.sovereignBonus:b.natureBonus):n.down===i?-b.natureBonus:0
    return Math.round((v+b.growth[i]*level*b.awakening[d.p-1].growth)*
      (1+d.rarity*b.rarityPower+d.ivs[i]/31*b.ivPower+d.purity/100*b.purityPower)*
      (1+sign)*(d.shiny?1+b.shiny.bonus:1)*(bond?1+bond*b.legacy.bondBonus:1))
  })
}
export function shinyChance(vip:boolean,event:number){
  return Math.min(b.shiny.maxMultiplier,event+(vip?b.shiny.vipBonus:0))/b.shiny.denominator
}
export const zoneBand=(zone:number)=>[20,50,68,76].filter(min=>c.zones[zone].min>=min).length
export const trainingCost=(level:number)=>b.training.unit*level*level
export function encounter(zone:number,level:number,vip:boolean,event:number,draw:Draw=randomInt){
  const table=c.zones[zone].spawnTable
  const species=table[spawnRoll[zone](draw)].hero
  const shiny=draw(b.shiny.denominator*100)<shinyChance(vip,event)*b.shiny.denominator*100
  const band=zoneBand(zone)
  const scale=Math.max(b.zoneScaling.minDanger[band],b.danger[c.heroes[species].rarity])*(shiny?1+b.shiny.bonus:1)
  const curve=([base,linear,square]:number[])=>Math.round((base+linear*level+square*level**2)*scale)
  const factor=b.zoneScaling.gap**Math.max(0,c.zones[zone].min-level)
  const max=Math.round(curve(b.enemyHP)*b.zoneScaling.hp[band]*factor)
  return {species,shiny,hp:max,max,damage:Math.round(curve(b.enemyAttack)*b.zoneScaling.attack[band]*factor)}
}
export type BattleEvent={at:number,target:{id:number,shiny:boolean,p?:number},hp:number,max:number,
  incoming:number,damage:number,heal:number,orb?:number,caught?:boolean,released?:boolean}
// Only evaluate a fresh capture. Stored heroes are never candidates here.
export function autoRelease(data:Soul,threshold:number,duplicate:boolean){
  return threshold>0&&duplicate&&!data.recruit&&!data.shiny&&data.p<5&&data.rarity<4&&data.score<threshold
}
export function initial(){
  return {legacy:{workshop:{coins:0,revision:0,trail:-1,trails:[] as number[],
    styles:{} as Record<number,MountStyle>},boxes:0,prestige:0,xp:0,mounts:[] as number[],equipped:-1,fragments:0,day:-1,entries:[0,0],
    receipt:null as null|{key:string,action:string,id:number,damage:number,drop:number,paid:number,spentFragments?:number,coins?:number}},scoreVersion:3,releaseBelow:0,released:0,trainedUntil:0,auto:true,smart:false,seen:[] as number[],event:null as BattleEvent|null,zone:0,level:1,xp:0,xpDay:-1,dailyKills:0,kills:0,zoneKills:{} as Record<number,number>,rest:0,cooldown:0,
    enemy:null as ReturnType<typeof encounter>|null,potion:0,orb:0,minRarity:0,threshold:50,
    potions:b.potions.map((_,i)=>i?0:b.startingPotions),orbs:b.orbs.map((_,i)=>i?0:b.startingOrbs),
    templeUntil:0,wardUntil:0,endgameGold:0,huntIncome:{day:-1,current:0,previous:0},last:'Caçada iniciada'}
}
export type Hunt=ReturnType<typeof initial>
export type Fighter=Hero & {stats:number[]}
export function fight(s:Hunt,team:Fighter[],event?:BattleEvent,time=event?.at??0){
  const enemy=s.enemy!
  if(s.cooldown)s.cooldown--
  const front=team.find(h=>h.hp>0)!
  const before=front.hp
  front.hp=Math.max(0,front.hp-Math.max(1,enemy.damage-Math.floor(front.stats[2]*b.defenseScale)))
  if(event)event.incoming=before-front.hp
  if(front.hp&&front.hp*100<front.stats[0]*s.threshold&&!s.cooldown&&s.potions[s.potion]){
    s.potions[s.potion]--
    s.cooldown=b.cooldown
    const hurt=front.hp
    front.hp=Math.min(front.stats[0],front.hp+b.potions[s.potion].heal)
    if(event)event.heal=front.hp-hurt
  }
  let attack=0
  for(const h of team)if(h.hp)attack+=Math.round(h.stats[1]*(1+h.stats[3]/b.speedScale))
  if(!attack){
    s.enemy=null
    s.rest=s.level===b.levelCap&&time<s.wardUntil?b.temple.ward.respawn:b.respawn
    s.last='Derrota · recuo ao acampamento'
    return false
  }
  if(time<s.trainedUntil)attack=Math.round(attack*(1+b.training.bonus))
  if(event)event.damage=attack
  enemy.hp=Math.max(0,enemy.hp-attack)
  return enemy.hp===0
}

const baseXP=(level:number)=>b.xpKill[0]+level*b.xpKill[1]
// Interpolate kill counts, then convert to XP at the level being completed.
const makeThresholds=()=>Array.from({length:b.levelCap+1},(_,level)=>{
  const anchors=b.progression.killsByLevel
  if(level===0||level===b.levelCap)return 0
  const i=anchors.findIndex(([start])=>start>=level)
  const [end,high]=anchors[i]
  if(level===end)return baseXP(level)*high
  const [start,low]=anchors[i-1]
  return Math.round(baseXP(level)*(low+(high-low)*(level-start)/(end-start)))
})
let thresholds=makeThresholds()
export function refreshCurves(){
  thresholds=makeThresholds()
  purityRoll=weighted(b.purityWeights)
  advancedRoll=weighted(b.purityAdvanced)
}
export const required=(level:number)=>thresholds[level]
export function killGold(level:number){
  const base=b.goldKill[0]+level*b.goldKill[1],curve=b.earlyGold
  if(!curve||level<=curve.start||level>=curve.end)return Math.round(base)
  const weight=Math.min(1,(level-curve.start)/(curve.low-curve.start),(curve.end-level)/(curve.end-curve.high))
  return Math.round(base*(1-curve.reduction*weight))
}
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
    for(const h of team)h.stats=stats(h.data,s.level,h.bond)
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
