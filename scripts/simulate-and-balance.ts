import {execFile} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {writeFileSync,renameSync} from 'node:fs'
import {b,c,refreshCurves} from '../server/combat'
import {adjustPurity,genetics,metrics} from './phase7-pilot'
import {survival} from './phase7-wipe'
import {type Result7,distribution,sum,total,supplies,burn} from './phase7'
import base from './phase7-base.json'
import cfg from './phase5-scenario.json'

function anchors(){
  if(JSON.stringify(b.awakening.map(v=>v.probability))!=='[0.5,0.3,0.16,0.0391,0.0009]'||
    b.shiny.denominator!==180000||b.manifest!==.069||b.cooldown!==3||b.temple.minScore!==3.5||b.temple.count!==10||
    b.temple.bonus!==.35||b.economy.rake!==.12||b.economy.vipFee!==.08||b.teamLimit!==5||
    c.heroes.length!==92||b.potions.length!==6||b.orbs.length!==4)throw Error('Âncora alterada')
  for(const z of c.zones)for(const {hero} of z.spawnTable)
    if(z.min<[1,1,1,50,68,76][c.heroes[hero].rarity])throw Error('Zona inválida')
}
function worker(start:number,stride:number,groups:number){
  return new Promise<{rows:Result7[],counts:ReturnType<typeof distribution>}>((resolve,reject)=>{
    const file=fileURLToPath(new URL('phase7-worker.ts',import.meta.url))
    const task=execFile(process.execPath,['--import','tsx',file,String(start),String(stride),String(groups)],
      {maxBuffer:32*1024*1024},(err,data)=>err?reject(err):resolve(JSON.parse(data)))
    task.stderr?.pipe(process.stderr,{end:false})
    task.stdin!.end(JSON.stringify(b))
  })
}
async function simulate(groups:number){
  const stride=Math.min(4,groups)
  const parts=await Promise.all(Array.from({length:stride},(_,i)=>worker(i,stride,groups)))
  const counts=distribution()
  for(const part of parts)for(const k of Object.keys(counts) as (keyof typeof counts)[]){
    part.counts[k].forEach((n,i)=>counts[k][i]+=n)
  }
  const rows=parts.flatMap(part=>part.rows).sort((a,b)=>a.id-b.id)
  if(rows.length!==10*groups||rows.some((p,i)=>p.id!==i||p.days.length!==30)||sum(rows.flatMap(p=>p.days.map(d=>d.net))))throw Error('Amostra inconsistente')
  return {rows,counts}
}
const clamp=(v:number)=>Math.max(.8,Math.min(1.2,v))
function step(old:number,target:number){
  return Math.max(Math.ceil(.8*old),Math.min(Math.floor(1.2*old),Math.round(target)))
}
function parameters(){
  return structuredClone({purityWeights:b.purityWeights,purityAdvanced:b.purityAdvanced,purityPowerCurve:b.purityPowerCurve,
    zoneScaling:b.zoneScaling,progression:b.progression,training:b.training,temple:b.temple,
    potions:b.potions,orbs:b.orbs,goldKill:b.goldKill})
}
const history:{round:number,genetic:number,parameters:ReturnType<typeof parameters>,metrics?:ReturnType<typeof metrics>}[]=[]
anchors()
const fixed=process.argv.includes('--fixed')
// In fixed mode, use the live values throughout, including the first pass.
if(!fixed)for(const k of Object.keys(parameters()) as (keyof ReturnType<typeof parameters>)[])Object.assign(b,{[k]:structuredClone(base[k])})
refreshCurves()
const before=parameters()
let quality=genetics()
for(let round=1;round<=15;round++){
  if(quality<.08||quality>.14){
    if(fixed)throw Error('Genética fora da meta com parâmetros fixos')
    adjustPurity(quality)
    quality=genetics()
  }
  anchors()
  refreshCurves()
  const entry:typeof history[number]={round,genetic:quality,parameters:parameters()}
  history.push(entry)
  console.log('Rodada',round,'genética',quality)
  if((quality<.08||quality>.14)&&round<15)continue
  const matrix=survival()
  const {rows,counts}=await simulate(cfg.groups)
  const summary=entry.metrics=metrics(rows)
  console.table(summary)
  const [free,vip,,all]=summary
  const month=total(rows.flatMap(p=>p.days))
  const green=month.bands.every(n=>n<.3*month.captures)&&supplies(month)>=burn(month)*.55&&month.zones.every(n=>n>0)&&all.ratio>=1.04&&all.ratio<=1.16&&all.consume>=.55&&
    summary.every(x=>x.margin>=.15&&x.margin<=.35)&&free.hero>=12&&free.hero<=16&&vip.hero>=7&&vip.hero<=10&&
    rows.every(p=>p.heroic>0)&&matrix.every(r=>r.high>.8*r.trials)&&
    all.food>=.08&&all.food<=.14&&month.p34>month.food/2&&month.elite<.0005*month.captures&&month.invalid===0
  if(green){
    const data={seed:cfg.seed,before,history,matrix,rows,counts}
    const {report7}=await import('./phase7-report')
    const report=report7(data)
    const files={'reports/phase7.json':JSON.stringify(data)+'\n','BALANCE_REPORT.md':report,
      'shared/data/balance-config.json':JSON.stringify(b,null,2)+'\n'}
    for(const [path,body] of Object.entries(files))writeFileSync(path+'.tmp',body)
    for(const path of Object.keys(files))renameSync(path+'.tmp',path)
    console.log('Convergência validada · 300 contas · 30 dias')
    break
  }
  if(fixed)throw Error('Metas não atingidas com parâmetros fixos')
  if(round===15)throw Error('Metas não atingidas, configuração preservada')
  if(all.food<.08||all.food>.14)quality=all.food
  const price=clamp((1-.23)/(1-all.margin))
  const pressure=clamp(all.ratio/1.1)
  const tempo=clamp(.5*(14/free.hero+8.5/vip.hero))
  for(const p of b.potions){
    p.cost=step(p.cost,p.cost*price)
    if(matrix.some(x=>x.normal>x.trials*.5))p.heal=step(p.heal,p.heal*1.02)
  }
  for(const [i,o] of b.orbs.entries()){
    o.cost=step(o.cost,o.cost*(i===3?.78/(1-summary[2].margin):price))
    if(i!==3)o.chance=Math.min(b.orbs[i+1].chance,o.chance*clamp(1+(all.margin-.23)*.25))
  }
  b.training.unit=step(b.training.unit,b.training.unit*pressure**3)
  b.temple.fee=step(b.temple.fee,b.temple.fee*pressure)
  b.goldKill=b.goldKill.map(v=>v*clamp(1/Math.sqrt(pressure)))
  b.progression.killsByLevel.forEach(r=>r[1]=step(r[1],r[1]*tempo))
  if(matrix.some(r=>r.high<=.8*r.trials))b.zoneScaling.gap*=1.08
}
export type Study7={seed:number,before:ReturnType<typeof parameters>,history:typeof history,matrix:ReturnType<typeof survival>,rows:Result7[],counts:ReturnType<typeof distribution>}
