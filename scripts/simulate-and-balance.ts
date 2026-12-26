import {writeFileSync} from 'node:fs'
import {run} from './run-scenario'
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

async function main(){
  console.log('Simulando 30 dias com Templo')
  const withTemple=summarize(await run(live))
  console.log('Simulando 30 dias sem Templo')
  const withoutTemple=summarize(await run(live,cfg.seed,true))
  const data:Study={cfg,live,progression:b.progression,withTemple,withoutTemple}
  const {report,checks}=await import('./report')
  writeFileSync('reports/phase5.json',JSON.stringify(data,null,2)+'\n')
  writeFileSync('BALANCE_REPORT.md',report(data))
  for(const test of checks(data)){
    console.log(test.label,test.value,test.ok?'OK':'Fora da meta')
    if(!test.ok)process.exitCode=1
  }
}
await main()
