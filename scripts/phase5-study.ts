import {add,counters,live,spent,type Result,type Prices} from './population'
import cfg from './phase5-scenario.json'
import {b} from '../server/combat'

function summarize(rows:Result[]){
  if(rows.length!==cfg.groups*cfg.profiles.reduce((n,p)=>n+p.size,0))throw Error('Amostra incompleta')
  const daily=Array.from({length:cfg.days},(_,index)=>rows.reduce((a,r)=>add(a,r.days[index]),counters()))
  const month=daily.reduce(add,counters())
  if(month.transfer!==0||month.gold-spent(month)!==rows.reduce((n,r)=>n+r.gold,0))throw Error('Falha de conciliação')
  return {daily,profiles:cfg.profiles.map(({name})=>{
    const group=rows.filter(r=>r.profile===name)
    const days=Array.from({length:cfg.days},(_,index)=>group.reduce((a,r)=>add(a,r.days[index]),counters()))
    return {name,days,players:group.map(({days,profile,credits,...metrics})=>metrics)}
  })}
}
export type Study={cfg:typeof cfg,live:Prices,progression:typeof b.progression,
  withTemple:ReturnType<typeof summarize>,withoutTemple:ReturnType<typeof summarize>}
