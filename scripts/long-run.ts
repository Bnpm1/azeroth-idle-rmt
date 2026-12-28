import {mountAudit} from './mount-audit'
import {spending} from './legacy-policy'
import assert from 'node:assert/strict'
import {distribution,profiles,sum} from './phase7'
import cfg from './phase5-scenario.json'

export const seeds=[cfg.seed,940019,20260317]
export const horizon=process.env.AZEROTH_SIM_DAYS==='365'?365:90
const flows=['astralMount','armor','expedition','renown','forge','usedFragments','bond', 'prestige', 'expansion', 'guild', 'boss', 'raid', 'mount', 'fragments', 'rolls', 'bossRuns', 'raidRuns', 'bossDamage', 'raidDamage','issued','burned','transfer','potions','orbs','training','upkeep','temple','wards','wardGold','fees','kills','captures','p5','astral','full','released'] as const
type Flow=Record<typeof flows[number],number>
type Player={id:number,profile:string,gold:number,days:(Flow & {level:number})[]}
type Counts=ReturnType<typeof distribution>
export type Batch={seed:number,group:number,rows:Player[],counts:Counts}

export function wealth(wallets:number[]){
  assert(wallets.length>0&&wallets.every(v=>Number.isSafeInteger(v)&&v>=0),'Saldo inválido')
  const sorted=[...wallets].sort((a,b)=>a-b)
  const n=sorted.length,total=sum(sorted)
  const share=(a:number[])=>total?sum(a)/total:0
  // The study has exactly 300 accounts per world, so no fractional deciles.
  const top=(pct:number)=>share(sorted.slice(-Math.ceil(n*pct/100)))
  return {
    stock:total,median:(sorted[Math.floor((n-1)/2)]+sorted[Math.floor(n/2)])/2,
    average:total/n,top1:top(1),top10:top(10),bottom50:share(sorted.slice(0,Math.floor(n/2))),
    gini:total?sum(sorted.map((v,i)=>(2*i+1-n)*v))/(n*total):0
  }
}

function snapshot(players:Player[],balances:number[],day:number){
  const values=players.map(p=>balances[p.id])
  const flow=Object.fromEntries(flows.map(k=>[k,sum(players.map(p=>p.days[day][k]))])) as Flow
  assert.equal(flow.burned,flow.orbs+flow.potions+flow.training+flow.upkeep+flow.temple+flow.fees+spending(flow))
  return {...flow,...wealth(values),cap:players.filter(p=>p.days[day].level===80).length}
}

export function summarize(seed:number,parts:Batch[]){
  const counts=distribution()
  assert.equal(parts.length,cfg.groups)
  const size=sum(profiles.map(p=>p.size))
  for(const [i,part] of parts.entries()){
    assert.equal(part.seed,seed)
    assert.equal(part.group,i)
    assert.equal(part.rows.length,size)
    for(const k of Object.keys(counts) as (keyof Counts)[]){
      assert.equal(part.counts[k].length,counts[k].length)
      part.counts[k].forEach((v,j)=>{counts[k][j]+=v})
    }
  }
  const players=parts.flatMap(p=>p.rows)
  const balances=players.map(()=>0)
  const groups=profiles.map(({name,size})=>{
    const group=players.filter(p=>p.profile===name)
    assert.equal(group.length,size*cfg.groups)
    return group
  })
  const checkpoints:number[][]=[]
  let outstanding=0
  const daily=Array.from({length:horizon},(_,day)=>{
    for(const [id,p] of players.entries()){
      assert.equal(p.id,id)
      assert.equal(p.days.length,horizon)
      const d=p.days[day]
      balances[id]+=d.issued-d.burned+d.transfer
    }
    const all=snapshot(players,balances,day)
    outstanding+=all.issued-all.burned
    assert.equal(all.transfer,0)
    assert.equal(all.stock,outstanding)
    if((day+1)%30===0)checkpoints.push([...balances])
    return {...all,profiles:groups.map(g=>snapshot(g,balances,day))}
  })
  assert.deepEqual(players.map(p=>p.gold),balances)
  for(const [key,values] of [['captures',counts.bins],['captures',counts.zones],['p5',counts.p5],['astral',counts.astral]] as const)
    assert.equal(sum(values),sum(daily.map(d=>d[key])))
  for(const [i,n] of counts.bins.entries()){
    const a=counts.astral[i],p=counts.p5[i],both=counts.both[i]
    assert(both<=Math.min(a,p)&&a+p-both<=n)
    assert(i%1001>=600||a===0)
    assert(i%1001<=600||n===a)
  }
  return {seed,daily,counts,checkpoints,mounts:mountAudit(seed,players)}
}
export type World90=ReturnType<typeof summarize>
