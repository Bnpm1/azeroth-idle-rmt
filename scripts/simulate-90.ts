import {economyWindows} from './economy-windows'
import {execFile} from 'node:child_process'
import {mkdirSync,mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {b,c} from '../server/combat'
import {adoptionRates,optsIn} from './ward-rates'
import {profiles} from './phase7'
import {horizon,seeds,summarize,type Batch} from './long-run'
import previous from '../reports/fixed-ward-baseline.json'
import cfg from './phase5-scenario.json'

const sensitivity=horizon===365||process.argv.includes('--sensitivity')
const stride=4
function worker(directory:string,start:number,off=false){
  return new Promise<void>((resolve,reject)=>{
    const file=fileURLToPath(new URL('long-run-worker.ts',import.meta.url))
    const args=[directory,String(start),String(stride),...seeds.map(String)]
    if(off)args.push('--sensitivity-off')
    const child=execFile(process.execPath,['--import','tsx',file,...args],err=>err?reject(err):resolve())
    child.stdout?.pipe(process.stdout,{end:false})
  })
}

function simulateWorlds(directory:string,rate:number){
  return seeds.map((seed,index)=>{
    const parts=Array.from({length:cfg.groups},(_,group)=>{
      const enabled=optsIn(group,rate)
      const subdir=!enabled&&optsIn(group,80)?'off':''
      const file=join(directory,subdir,(group*seeds.length+index)+'.json')
      const batch=JSON.parse(readFileSync(file,'utf8')) as Batch
      if(!enabled&&batch.rows.some(p=>p.days.some(d=>d.wards)))throw Error('Adesão divergente em '+file)
      return batch
    })
    return summarize(seed,parts)
  })
}
function publish(directory:string){
  const worlds=simulateWorlds(directory,80)
  if(sensitivity){
    const results=adoptionRates.map(rate=>({rate,worlds:rate===80?worlds:simulateWorlds(directory,rate)}))
    if(horizon===365){
      const windows=results.flatMap(({rate,worlds})=>worlds.map(({seed,daily})=>({rate,seed,windows:economyWindows(daily)})))
      writeFileSync('reports/phase7-365-windows.json',JSON.stringify(windows)+'\n')
      writeFileSync('reports/phase7-365.json',JSON.stringify(results)+'\n')
      console.log('365 dias concluídos e saldos conciliados nas quatro adesões e três sementes.')
      return
    }
    writeFileSync('reports/phase7-sensitivity.json',JSON.stringify(results)+'\n')
  }
  const data={horizon,previous,upkeep:b.upkeep,ward:b.temple.ward,wardName:c.wardName,profiles,groups:cfg.groups,rarities:c.rarities,manifest:b.manifest,
    astralDenominator:b.shiny.denominator,vipBonus:b.shiny.vipBonus,worlds}
  const json=JSON.stringify(data)
  const view=readFileSync(new URL('long-run-view.html',import.meta.url),'utf8')
  writeFileSync('reports/phase7-90.json',json+'\n')
  writeFileSync('reports/phase7-90.html',view.replace('DATA_HERE',()=>json.replaceAll('<','\\u003c')))
  console.log('90 dias concluídos e saldos conciliados nas três sementes.')
}

// An explicit directory aggregates existing worker outputs without replaying them.
const existing=process.argv.slice(2).find(arg=>arg!=='--sensitivity')
if(existing)publish(existing)
else{
  const directory=mkdtempSync(join(tmpdir(),'azeroth-90-'))
  try{
    const off=join(directory,'off')
    if(sensitivity)mkdirSync(off)
    const results=await Promise.allSettled(Array.from({length:stride},async(_,i)=>{
      await worker(directory,i)
      if(sensitivity)await worker(off,i,true)
    }))
    for(const result of results)if(result.status==='rejected')throw result.reason
    publish(directory)
  }finally{rmSync(directory,{recursive:true,force:true})}
}
