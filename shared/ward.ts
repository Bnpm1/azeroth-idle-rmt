import b from './data/balance-config.json'

type Income={day:number,current:number,previous:number}
const utcDay=(ms:number)=>Math.floor(ms/86400000)

// Use the kill timestamp, including when settling offline across UTC midnight.
export function recordHuntGold(income:Income,time:number,gold:number){
  const day=utcDay(time)
  if(day!==income.day){
    income.previous=day===income.day+1?income.current:0
    income.current=0
    income.day=day
  }
  income.current+=gold
}

export function wardQuote(income:Income,time:number){
  const elapsed=utcDay(time)-income.day
  const earned=elapsed===0?income.previous:elapsed===1?income.current:0
  const {minFee,maxFee,allowance,percent}=b.temple.ward
  const fee=Math.min(maxFee,minFee+Math.floor(Math.max(0,earned-allowance)*percent/100))
  return {earned,fee}
}
