import {b,refreshCurves,roll,score} from '../server/combat'
import {stream} from './population'
import {cohort,profiles,total,burn,supplies} from './phase7'
export function genetics(){
  const draw=stream(42731)
  let count=0
  for(let i=0;i<100000;i++)if(score(roll(draw))>=b.temple.minScore)count++
  return count/100000
}
// Keep the six weights fixed. Only shift purity within the upper bands.
export function adjustPurity(share:number){
  b.purityPowerCurve*=share<.08?.85:1.15
  refreshCurves()
}
export function metrics(rows:ReturnType<typeof cohort>){
  return [...profiles.map(p=>p.name),'All'].map(name=>{
    const a=rows.filter(p=>name==='All'||p.profile===name)
    const late=total(a.flatMap(p=>p.days.slice(14))),d=total(a.flatMap(p=>p.days))
    const avg=(key:'heroic'|'end'|'cap')=>a.reduce((n,p)=>n+(p[key]||31*86400),0)/a.length/86400
    return {name,hero:avg('heroic'),end:avg('end'),cap:avg('cap'),ratio:late.gold/burn(late),margin:1-supplies(late)/late.gold,
      consume:supplies(late)/burn(late),food:d.food/d.captures,rit:d.rituals/a.length,xp:d.buffed/d.ticks,wipes:d.wipes/a.length,
      gold:late.gold/a.length,train:late.train/a.length,temple:late.temple/a.length,full:d.full/a.length}
  })
}
