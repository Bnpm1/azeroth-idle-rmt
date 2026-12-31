import {expect,it} from 'vitest'
import {b,initial,killGold} from '../server/combat'
import {recordHuntGold,wardQuote} from '../shared/ward'
import {expeditionUpkeep,upkeepStatus} from '../shared/upkeep'
import {adoptionRates,optsIn} from '../scripts/ward-rates'

const {grace,dailyAllowance}=b.upkeep
const day=86400000

it('cobra apenas o excedente simultâneo das duas isenções e mantém a base bruta da Égide',()=>{
  const state=initial()
  const credit=(ms:number,gold:number,level=80)=>{
    recordHuntGold(state.huntIncome,ms,gold)
    return expeditionUpkeep(state,level,gold)
  }
  expect(credit(0,10000,79)).toBe(0)
  expect(state.endgameGold).toBe(0)
  expect(credit(day,grace-42)).toBe(0)
  expect(upkeepStatus(state,day).exempt).toBe(42)
  expect(credit(day,82)).toBe(5)
  expect(upkeepStatus(state,2*day).exempt).toBe(dailyAllowance)
  expect(credit(2*day,dailyAllowance)).toBe(0)
  expect(credit(2*day,82)).toBe(11)
  expect(wardQuote(state.huntIncome,3*day)).toEqual({earned:dailyAllowance+82,fee:12006})
  expect(credit(4*day,82)).toBe(0)
})

it('preserva frações entre abates e reinicia a franquia diária às 00h UTC',()=>{
  const state=initial(),gold=killGold(80)
  state.endgameGold=grace
  for(const ms of [day-1,day]){
    let paid=0
    for(let i=0;i<40000;i++){
      recordHuntGold(state.huntIncome,ms,gold)
      paid+=expeditionUpkeep(state,80,gold)
    }
    expect(paid).toBe(Math.floor((gold*40000-dailyAllowance)*b.upkeep.percent/100))
  }
})

it('mantém os grupos originais de 80% e compara amostras aninhadas',()=>{
  const groups=Array.from({length:30},(_,i)=>i)
  expect(groups.filter(i=>optsIn(i,80))).toEqual(groups.filter(i=>i%5!==4))
  for(const rate of adoptionRates){
    expect(groups.filter(i=>optsIn(i,rate))).toHaveLength(rate*3/10)
    expect(groups.every(i=>!optsIn(i,rate)||optsIn(i,rate+10))).toBe(true)
  }
})

it('só aplica a alíquota avançada à parcela nova e preserva centavos em lotes',()=>{
  function settle(parts:number[]){
    const s=initial()
    s.endgameGold=b.upkeep.advancedAt-40
    recordHuntGold(s.huntIncome,0,dailyAllowance)
    let fee=0
    for(const amount of parts){
      recordHuntGold(s.huntIncome,0,amount)
      fee+=expeditionUpkeep(s,80,amount)
    }
    expect(upkeepStatus(s,0).rate).toBe(21)
    recordHuntGold(s.huntIncome,day,dailyAllowance)
    expect(expeditionUpkeep(s,80,dailyAllowance)).toBe(0)
    return fee
  }
  expect(settle([140])).toBe(26)
  expect(settle([13,27,100])).toBe(26)
  expect(settle(Array(140).fill(1))).toBe(26)
})

it('preserva o tutorial e o ouro do nível 60 em diante com curva monotônica',()=>{
  for(let level=1;level<=80;level++){
    const base=Math.round(b.goldKill[0]+level*b.goldKill[1])
    if(level<=10||level>=60)expect(killGold(level)).toBe(base)
    if(level>1)expect(killGold(level)).toBeGreaterThanOrEqual(killGold(level-1))
  }
  expect(killGold(40)).toBe(35)
})
