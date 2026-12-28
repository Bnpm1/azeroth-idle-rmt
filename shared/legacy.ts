import b from './data/balance-config.json'
export const rules=b.legacy
export const prestigeCost=(rank:number)=>rules.prestige.find(([limit])=>rank<limit)?.[1]
export const fortressGoal=rules.fortress.reduce((n,x)=>n+x,0)
export function fortress(gold:number){
  let level=0
  for(const cost of rules.fortress){
    if(gold<cost)break
    level++
    gold-=cost
  }
  return {level,progress:gold,cost:rules.fortress[level]??0}
}
export function pool(owned:number[]){
  return rules.mountWeights.map((weight,id)=>({id,weight})).filter(m=>!owned.includes(m.id))
}
export function rollMount(owned:number[],draw:(max:number)=>number){
  const options=pool(owned)
  if(!options.length)throw Error('Coleção completa')
  let ticket=draw(options.reduce((n,m)=>n+m.weight,0))
  for(const m of options)if((ticket-=m.weight)<0)return m.id
  throw Error('Sorteio inválido')
}
type Party={stats:number[],hp:number}[]
export function raidDamage(team:Party,fort:number){
  const power=team.reduce((n,h)=>n+(h.hp>0?h.stats[1]*(1+h.stats[3]/b.speedScale):0),0)
  return Math.round(power*rules.turns*(1+fort*rules.fortBonus))
}
export function strike(team:Party,mode:number,fort:number,draw:(max:number)=>number){
  const damage=raidDamage(team,mode===1?fort:0)
  return {damage,drop:damage>0&&draw(100)<rules.targets[mode].drop?1:0}
}
export const titleIndex=(rank:number)=>rules.prestige.filter(([limit])=>rank>=limit).length-1

export const mountTitleIndex=(rank:number)=>rules.mountMilestones.filter(n=>rank>=n).length-1
export const weekUTC=(day:number)=>Math.floor((day+3)/7) // Monday, 00:00 UTC
