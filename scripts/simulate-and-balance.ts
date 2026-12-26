import {writeFileSync,readFileSync,renameSync} from 'node:fs'
import {b,c,encounter,type Item} from '../server/combat'
import {World} from '../server/world'
import {openDB} from '../server/db'
import {play} from '../server/game'

const cfg=b.simulation
const original=b.soloHealerDamage
const realRandom=Math.random
const apply=process.argv.includes('--apply')
const runs=cfg.rounds*c.races.length
// Each candidate plays against identical, independent starting seeds.
function seeded(seed:number){
  return ()=>{
    seed=(Math.imul(1664525,seed)+1013904223)>>>0
    return seed/4294967296
  }
}
function run(cls:number,spec:number,n:number){
  const db=openDB()
  try{
    Math.random=seeded(cfg.seed+Math.imul(10007,(cls*3+spec)*runs+n))
    db.exec("INSERT INTO users(email,hash,last_ms) VALUES('sim','unused',0); INSERT INTO wallets(user) VALUES(1)")
    const race=n%c.races.length
    play(db,1,{type:'create',class:cls,spec,race,name:'Sim'})
    const w=new World(db,1,0),h=w.heroes[0],s=h.state
    const profile=c.classes[cls].specs[spec]
    const equipped=new Map<number,Item>()
    const score=(i:Item)=>{
      const [str,agi,int]=i.data.stats
      return [profile.magic?int:str+agi,i.data.stats.reduce((a,v)=>a+v,0)]
    }
    let last=0,attempts=0,seconds=0,finished=false
    while(seconds<cfg.maxHours*3600){
      w.advance(h,cfg.step,seconds*1000)
      seconds+=cfg.step
      for(const i of w.items('AND id>? ORDER BY id',[last])){
        last=i.id
        if(i.slot<0) continue
        const prev=equipped.get(i.slot)
        const [power,total]=score(i)
        if(prev){
          const [old,oldTotal]=score(prev)
          if(power<old||power===old&&total<=oldTotal) continue
        }
        equipped.set(i.slot,{...i,equipped:h.id,bound:1})
      }
      w.equipped=[...equipped.values()]
      let points=Math.max(0,s.level-b.talentStart+1)
      for(const i of [0,2,1]){
        s.talents[i]=Math.min(points,b.talentCaps[i])
        points-=s.talents[i]
      }
      const z=c.zones[s.zone]
      if(s.level<z.max||s.rest) continue
      attempts++
      const result=encounter([w.fighter(h)],z.max,false)
      if(!s.hp) s.rest=b.respawn
      if(!result.win) continue
      if(!z.next.length){finished=true;break}
      s.zone=z.next[n%z.next.length]
      s.enemy=0
    }
    return {cls,spec,race,role:profile.role,seconds,level:s.level,attempts,kills:s.kills,gold:w.gold,drops:w.drops,
      finished}
  }finally{db.close();Math.random=realRandom}
}
type Row=ReturnType<typeof run>
function stats(rows:Row[]){
  const values=rows.map(r=>r.seconds).sort((a,b)=>a-b)
  const quantile=(q:number)=>values[Math.ceil(q*rows.length)-1]
  return {runs:rows.length,completed:rows.filter(r=>r.finished).length,
    median:quantile(.5),p90:quantile(.9),max:quantile(1),
    meanAttempts:rows.reduce((s,r)=>s+r.attempts,0)/rows.length,
    kills:rows.reduce((s,r)=>s+r.kills,0),gold:rows.reduce((s,r)=>s+r.gold,0),drops:rows.reduce((s,r)=>s+r.drops,0)}
}
function simulate(healers:boolean){
  return c.classes.flatMap((cl,i)=>cl.specs.flatMap((s,j)=>
    (s.role==='healer')===healers?Array.from({length:runs},(_,n)=>run(i,j,n)):[]))
}
const base=simulate(false)
const dps=stats(base.filter(r=>r.role==='dps'))
const tank=stats(base.filter(r=>r.role==='tank'))
const candidates=[...new Set([original,...cfg.soloCandidates])].map(multiplier=>{
  b.soloHealerDamage=multiplier
  const rows=simulate(true)
  const metrics=stats(rows)
  const score=Math.abs(Math.log(metrics.median/dps.median))+(1-metrics.completed/metrics.runs)
  console.log({multiplier,...metrics})
  return {multiplier,rows,metrics,score}
})
b.soloHealerDamage=original
const best=candidates.slice().sort((a,b)=>a.score-b.score)[0]
const selected=apply?best:candidates[0]
b.soloHealerDamage=selected.multiplier
// Validation uses new seeds, disjoint from those used to tune solo damage.
const all=c.classes.flatMap((cl,i)=>cl.specs.flatMap((_,j)=>
  Array.from({length:runs},(_,n)=>run(i,j,n+runs*c.classes.length*3))))
b.soloHealerDamage=original
const profiles=c.classes.flatMap((cl,i)=>cl.specs.map((s,j)=>({
  name:cl.name+' / '+s.name,...stats(all.filter(r=>r.cls===i&&r.spec===j))
})))
const roles=['dps','tank','healer'].map(role=>stats(all.filter(r=>r.role===role)))
const ratio=Math.max(...roles.map(r=>r.median))/Math.min(...roles.map(r=>r.median))
const acceptable=profiles.every(p=>p.completed/p.runs>=cfg.minCompletion)&&ratio<=cfg.maxMedianRatio
const report={cfg,original,recommended:best.multiplier,selected:selected.multiplier,acceptable,ratio,
  overall:stats(all),validation:{dps:roles[0],tank:roles[1],healer:roles[2]},dps,tank,healer:selected.metrics,candidates:candidates.map(({rows,...m})=>m),profiles}
console.log({overall:report.overall,dps,tank,ratio,acceptable})
writeFileSync('reports/simulation.json',JSON.stringify(report,null,2)+'\n')
if(!acceptable) process.exitCode=1
else if(apply&&original!==best.multiplier){
  const file='shared/data/balance-config.json'
  const text=readFileSync(file,'utf8').replace(/"soloHealerDamage":\s*[\d.]+/,'"soloHealerDamage":'+best.multiplier)
  if(JSON.parse(text).soloHealerDamage!==best.multiplier) throw Error('Falha de configuração')
  writeFileSync(file+'.tmp',text)
  renameSync(file+'.tmp',file)
}
