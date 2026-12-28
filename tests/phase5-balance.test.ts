// The historical replay must use its original encounter pools as well as its prices.
vi.mock('../shared/data/azeroth-catalog.json',async original=>{
  const c=(await original<{default:typeof import('../shared/data/azeroth-catalog.json')}>()).default
  const pools=(await import('../reports/phase5-spawns.json')).default
  return {default:{...c,zones:c.zones.map((z,i)=>({...z,spawnTable:pools[i]}))}}
})
vi.mock('../shared/data/balance-config.json',async()=>{
  const old=(await import('../reports/phase5-config.json')).default
  return {default:{...(await import('../scripts/phase7-base.json')).default,...old,scoreCurves:{normal:[[0,0],[1000,1000]],astral:[[0,0],[1000,1000]]},purityAdvanced:old.purityWeights,
    purityPowerCurve:1,zoneScaling:{minDanger:Array(5).fill(1),gap:1,hp:Array(5).fill(1),attack:Array(5).fill(1)}}}
})
import {readFileSync} from 'node:fs'
import {expect,it,vi} from 'vitest'
import {add,counters,live,spent,simulate,ritualPlan} from '../scripts/population'
import cfg from '../scripts/phase5-scenario.json'
import type {Study} from '../scripts/phase5-study'
import {checks,report} from '../scripts/report'
import {b,killGold} from '../server/combat'

const study:Study=JSON.parse(readFileSync('reports/phase5.json','utf8'))

it('mantém o relatório e os preços publicados sincronizados',()=>{
  expect(study.cfg).toEqual(cfg)
  expect(study.live).toEqual(live)
  expect(study.progression).toEqual(b.progression)
  expect(report(study)).toBe(readFileSync('reports/phase5.md','utf8'))
  expect(live.temple).toBe(250*killGold(60))
  for(const prices of [live.potions,live.orbs]){
    expect(prices.every((cost,i)=>Number.isSafeInteger(cost)&&cost>(prices[i-1]??0))).toBe(true)
  }
})

it('concilia a emissão, as transferências e as compras em todo o mês',()=>{
  for(const run of [study.withoutTemple,study.withTemple]){
    expect(run.daily).toHaveLength(30)
    for(const [index,d] of run.daily.entries()){
      expect(run.profiles.map(g=>g.days[index]).reduce(add,counters())).toEqual(d)
      expect(d.transfer).toBe(0)
      expect(d.attempts).toBeLessThanOrEqual(d.kills)
      expect(d.drops).toBeLessThanOrEqual(d.attempts)
      expect(d.temple).toBe(d.rituals*live.temple)
    }
    for(const g of run.profiles){
      const d=g.days.reduce(add,counters())
      expect(g.players.reduce((n,p)=>n+p.gold,0)).toBe(d.gold+d.transfer-spent(d))
      expect(g.players.every(p=>p.gold>=0)).toBe(true)
    }
  }
})

it('valida progressão e equilíbrio dos três perfis sem subsidiar o F2P',()=>{
  expect(study.withTemple.profiles.map(g=>g.players.length)).toEqual([210,60,30])
  for(const g of study.withTemple.profiles){
    const d=g.days.slice(14).reduce(add,counters())
    expect(d.gold/spent(d)).toBeGreaterThanOrEqual(1.03)
    expect(d.gold/spent(d)).toBeLessThanOrEqual(1.18)
    expect(d.potions).toBeGreaterThan(d.orbs)
    expect(d.orbs).toBeGreaterThan(0)
    if(g.name==='F2P')expect(d.transfer).toBeLessThanOrEqual(0)
    expect(g.players.every(p=>p.level===b.levelCap&&p.ten>0&&p.ten<p.sixty&&p.sixty<p.eighty&&p.eighty<=30*86400)).toBe(true)
  }
  expect(checks(study).filter(t=>!t.ok)).toEqual([])
})

it('compara as mesmas contas e verifica o ganho efetivo do Templo antes do teto',()=>{
  for(const [i,g] of study.withTemple.profiles.entries()){
    const control=study.withoutTemple.profiles[i]
    expect(control.name).toBe(g.name)
    expect(control.players.map(p=>p.ten)).toEqual(g.players.map(p=>p.ten))
    expect(control.days.reduce(add,counters())).toMatchObject({rituals:0,temple:0,bonusXP:0})
    const d=g.days.reduce(add,counters())
    expect(d.bonusXP).toBeGreaterThan(0)
    expect(d.bonusXP).toBeLessThan(d.xp)
    expect(d.rituals*b.temple.count).toBeLessThanOrEqual(d.eligible)
    expect(g.players.every(p=>p.firstSet>0&&p.firstRitual>=p.firstSet&&p.firstRitual<p.eighty&&p.firstLevel<80)).toBe(true)
  }
})

it('reproduz os marcos históricos da Fase 5 com seis integrantes e a semente publicada',()=>{
  const cohort=simulate(0,live,cfg.seed,false,1,6)
  for(const group of study.withTemple.profiles){
    const sample=cohort.filter(p=>p.profile===group.name)
    expect(sample.length).toBeGreaterThan(0)
    sample.forEach((p,i)=>{
      const expected=group.players[i]
      expect(p.ten).toBe(expected.ten)
      expect(p.sixty).toBe(expected.sixty<=86400?expected.sixty:0)
      expect(p.eighty).toBe(expected.eighty<=86400?expected.eighty:0)
    })
  }
},15000)

it('planeja o ritual na desconexão e respeita o teto offline e as 12 horas',()=>{
  const hour=3600000
  const visit=hour,firstTick=(12-b.offlineHours.free)*hour+1000
  expect(ritualPlan(visit,firstTick,0)).toMatchObject({start:visit,count:2})
  expect(ritualPlan(visit,firstTick,4*hour)).toMatchObject({start:4*hour,count:1})
  expect(ritualPlan(visit,firstTick,8*hour).count).toBe(0)
  expect(ritualPlan(visit,visit+12*hour,0).count).toBe(0)
})
