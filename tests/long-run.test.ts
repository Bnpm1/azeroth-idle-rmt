import {spending} from '../scripts/legacy-policy'
import fixed from '../reports/fixed-ward-baseline.json'
import {expect,it} from 'vitest'
import {readFileSync} from 'node:fs'
import {wealth,seeds,horizon,type World90} from '../scripts/long-run'
import {b} from '../server/combat'
import {burn,sum,type Result7} from '../scripts/phase7'

it('calcula a concentração sobre os saldos e não sobre a receita',()=>{
  expect(wealth([0,0])).toMatchObject({gini:0,median:0,stock:0})
  expect(wealth([4,4,4,4])).toMatchObject({gini:0,median:4,bottom50:.5})
  expect(wealth([100,...Array(99).fill(0)])).toMatchObject({gini:.99,top1:1,top10:1,bottom50:0})
  expect(()=>wealth([-1,3])).toThrow()
})

it('reconcilia as três economias, as notas dos subconjuntos e a referência de 30 dias',()=>{
  const {worlds}:{worlds:World90[]}=JSON.parse(readFileSync('reports/phase7-90.json','utf8'))
  expect(worlds.map(w=>w.seed)).toEqual(seeds)
  for(const {seed,daily,counts,checkpoints} of worlds){
    const prior=fixed.worlds.find(w=>w.seed===seed)!
    const end=daily[horizon-1],[free,vip]=end.profiles
    expect(vip.average/free.average).toBeLessThan(prior.balances[1]/prior.balances[0])
    expect(free.stock/end.stock).toBeGreaterThan(prior.f2pShare)
    expect(end.gini).toBeLessThan(prior.gini)
    expect(daily).toHaveLength(horizon)
    const late=daily.slice(60)
    const ratio=sum(late.map(d=>d.issued))/sum(late.map(d=>d.burned))
    expect(ratio).toBeGreaterThanOrEqual(1.04)
    expect(ratio).toBeLessThanOrEqual(1.16)
    expect(sum(late.map(d=>d.wards))).toBeGreaterThan(0)
    expect(sum(counts.bins.slice(4004,5005))).toBeGreaterThan(sum(counts.bins.slice(5005)))
    expect(checkpoints).toHaveLength(3)
    let stock=0
    for(const [i,d] of daily.entries()){
      stock+=d.issued-d.burned
      expect(d.stock).toBe(stock)
      expect(d.transfer).toBe(0)
      expect(d.wardGold).toBeGreaterThanOrEqual(d.wards*b.temple.ward.minFee)
      expect(d.wardGold).toBeLessThanOrEqual(d.wards*b.temple.ward.maxFee)
      expect(sum(d.profiles.map(p=>p.wardGold))).toBe(d.wardGold)
      const xpCost=d.temple-d.wardGold
      expect(xpCost).toBeGreaterThanOrEqual(0)
      expect(xpCost%b.temple.fee).toBe(0)
      expect(sum(d.profiles.map(p=>p.wards))).toBe(d.wards)
      expect(sum(d.profiles.map(p=>p.stock))).toBe(stock)
      if((i+1)%30===0){
        const balances=checkpoints[Math.floor(i/30)]
        expect(balances).toHaveLength(300)
        expect(d).toMatchObject(wealth(balances))
      }
    }
    expect(sum(counts.bins)).toBe(sum(daily.map(d=>d.captures)))
    expect(sum(counts.astral)).toBe(sum(daily.map(d=>d.astral)))
    expect(sum(counts.p5)).toBe(sum(daily.map(d=>d.p5)))
    expect(counts.bins.every((n,k)=>counts.both[k]<=Math.min(counts.p5[k],counts.astral[k])&&
      counts.p5[k]+counts.astral[k]-counts.both[k]<=n&&
      (k%1001<=600||n===counts.astral[k])&&(k%1001>=600||counts.astral[k]===0))).toBe(true)
  }
  const ref:{seed:number,rows:Result7[]}=JSON.parse(readFileSync('reports/phase7.json','utf8'))
  const original=worlds.find(w=>w.seed===ref.seed)!
  expect(original.checkpoints[0]).toEqual(ref.rows.map(p=>p.gold))
  for(const [i,d] of original.daily.slice(0,30).entries()){
    const day=ref.rows.map(p=>p.days[i])
    expect(d).toMatchObject({issued:sum(day.map(r=>r.gold)),burned:sum(day.map(burn)),
      captures:sum(day.map(r=>r.captures)),p5:sum(day.map(r=>r.p5)),astral:sum(day.map(r=>r.rare[2]))})
  }
})

it('concilia a manutenção e controla a emissão nas quatro adesões em cada semente',()=>{
  const samples:{rate:number,worlds:World90[]}[]=JSON.parse(readFileSync('reports/phase7-sensitivity.json','utf8'))
  expect(samples.map(s=>s.rate)).toEqual([30,50,70,80])
  for(const {worlds} of samples){
    expect(worlds.map(w=>w.seed)).toEqual(seeds)
    for(const {daily,mounts} of worlds){
      expect(daily).toHaveLength(90)
      const late=daily.slice(60)
      const ratio=sum(late.map(d=>d.issued))/sum(late.map(d=>d.burned))
      expect(ratio).toBeGreaterThanOrEqual(1.04)
      expect(ratio).toBeLessThanOrEqual(1.16)
      expect(sum(late.map(d=>d.upkeep))).toBeGreaterThan(0)
      for(const key of ['bond','prestige','expansion','mount','guild','boss','raid','rolls'] as const){
        expect(sum(daily.map(d=>d[key]))).toBeGreaterThan(0)
      }
      let stock=0,fragments=0
      for(const d of daily){
        fragments+=d.fragments-b.legacy.fragments*d.rolls-(d.usedFragments??0)
        expect(fragments).toBeGreaterThanOrEqual(0)
        expect(d.fragments).toBeLessThanOrEqual(d.bossRuns+d.raidRuns)
        expect(sum(d.profiles.map(spending))).toBe(spending(d))
        expect(d.upkeep).toBe(sum(d.profiles.map(p=>p.upkeep)))
        expect(d.burned).toBe(d.potions+d.orbs+d.training+d.temple+d.fees+d.upkeep+spending(d))
        stock+=d.issued-d.burned
        expect(d.stock).toBe(stock)
      }
      expect(sum(mounts.rolled)).toBe(sum(daily.map(d=>d.rolls)))
      expect(mounts.bossDrops+mounts.raidDrops).toBe(sum(daily.map(d=>d.fragments)))
      expect(fragments).toBe(mounts.remaining)
      expect(mounts.rolled.every((n,i)=>n+mounts.bought[i]<=300)).toBe(true)
    }
  }
})

it('audita o ano desde o primeiro mês e testa a saturação dos gastos no fim do ano',async()=>{
  const {economyWindows}=await import('../scripts/economy-windows')
  const annual:{rate:number,worlds:World90[]}[]=JSON.parse(readFileSync('reports/phase7-365.json','utf8'))
  const report=JSON.parse(readFileSync('reports/phase7-365-windows.json','utf8'))
  expect(annual.map(a=>a.rate)).toEqual([30,50,70,80])
  expect(report).toHaveLength(12)
  for(const {rate,worlds} of annual){
    expect(worlds.map(w=>w.seed)).toEqual(seeds)
    for(const {seed,daily,mounts} of worlds){
      const windows=economyWindows(daily)
      expect(windows).toHaveLength(336)
      expect(windows).toEqual(report.find((v:{seed:number,rate:number})=>v.seed===seed&&v.rate===rate).windows)
      expect(windows.every(w=>w.ratio>=1.04&&w.ratio<=1.16)).toBe(true)
      expect(windows.slice(-61).every(w=>w.ratio<=w.withoutPermanent&&w.withoutPermanent<=w.withoutLegacy&&w.withoutLegacy<=1.16)).toBe(true)
      expect(mounts.remaining).toBe(sum(daily.map(d=>d.fragments-d.rolls*b.legacy.fragments-d.usedFragments)))
      expect(mounts.complete).toBe(300)
    }
  }
})
