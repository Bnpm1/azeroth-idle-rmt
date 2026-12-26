import {b,c,curve,gear,pick,type State,type Item} from './combat'

const p=b.progression
export const xpRequired=(level:number)=>Math.ceil(curve(b.xpRequired,level)*(level<10?p.early:level<60?p.middle:p.late))
export function xpPerKill(s:State,score:number,multiplier:number){
  if(s.level>=60&&(!s.instanceWins||score<s.level*p.endGear||!s.enchanted))return 0
  const fatigue=s.level>=60&&s.dailyKills>=p.fullKills?p.fatigue:1
  return Math.round(curve(b.xpKill,s.level)*multiplier*fatigue)
}
export function wear(s:State,level:number,count:number){
  s.durability=Math.max(0,(s.durability??b.economy.durability)-count)
  s.repairBill=(s.repairBill??0)+count*Math.round(curve(b.goldKill,level)*b.economy.wearEvery*p.repairShare)
}
export const repairCost=(bill:number)=>b.economy.repair+bill
export const craftCost=(units:number)=>units*b.economy.craft
export const harvest=(seconds:number)=>Math.floor(seconds/b.professionSeconds)*b.gather
export function enchant(i:Pick<Item,'plus'>,protect:boolean){
  const success=Math.random()<b.upgradeChance[i.plus]
  if(success)i.plus++
  else if(!protect)i.plus=Math.max(0,i.plus-b.failureLoss)
  return success
}
export function instanceLoot(d:typeof c.instances[number]){
  return d.legend>=0&&Math.random()<b.legendRate?gear(d.level,5,0,d.legend):gear(d.level,4,pick(d.tiers))
}
// One eligible roll per completed block. Legacy pity counted ordinary mobs.
export function legends(s:State,level:number,kills:number,collect:(i:ReturnType<typeof gear>)=>void){
  if(level<p.legendLevel)return
  if(s.legendKills==null){s.legendKills=0;s.pity=0}
  s.legendKills+=kills
  while(s.legendKills>=p.legendEvery){
    s.legendKills-=p.legendEvery
    s.pity++
    if(s.pity>=b.pity||Math.random()<b.legendRate*Math.max(1,s.pity/p.softPity)){
      s.pity=0
      collect(gear(level,5,0,Math.floor(Math.random()*c.legends.length)))
    }
  }
}
export function regularLoot(level:number){
  let roll=Math.random()*b.rarityWeights.reduce((v,w)=>v+w,0)
  const rarity=b.rarityWeights.findIndex(w=>(roll-=w)<0)
  return rarity>0?gear(level,rarity,rarity===4?Math.ceil(level*c.sets.length/b.levelCap):0):null
}
