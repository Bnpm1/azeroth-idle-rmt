import b from './data/balance-config.json'

type HuntLedger={endgameGold:number,huntIncome:{current:number}}

// Call once after crediting the gross kill to the UTC counter. Both
// exemptions overlap. Differencing cumulative fees preserves fractional
// gold between kills without rounding differently in offline batches.
export function expeditionUpkeep(state:HuntLedger,level:number,gold:number){
  if(level!==b.levelCap)return 0
  const {grace,dailyAllowance,percent,advancedAt,advancedPercent}=b.upkeep
  state.endgameGold+=gold
  const excess=Math.min(state.endgameGold-grace,state.huntIncome.current-dailyAllowance)
  if(excess<=0)return 0
  // Only the part above both the lifetime threshold and the daily allowance
  // gets the surcharge, even when a single kill crosses the threshold.
  const advanced=Math.max(0,Math.min(excess,state.endgameGold-advancedAt))
  const extra=advancedPercent-percent
  return Math.floor((excess*percent+advanced*extra)/100)
    -Math.floor((Math.max(0,excess-gold)*percent+Math.max(0,advanced-gold)*extra)/100)
}

// The next untaxed amount is the larger of the remaining exemptions.
export function upkeepStatus(state:HuntLedger & {huntIncome:{day:number}},now:number){
  const today=state.huntIncome.day===Math.floor(now/86400000)?state.huntIncome.current:0
  const graceLeft=Math.max(0,b.upkeep.grace-state.endgameGold)
  const dailyLeft=Math.max(0,b.upkeep.dailyAllowance-today)
  const advancedLeft=Math.max(0,b.upkeep.advancedAt-state.endgameGold)
  const rate=advancedLeft?b.upkeep.percent:b.upkeep.advancedPercent
  return {today,graceLeft,dailyLeft,advancedLeft,rate,exempt:Math.max(graceLeft,dailyLeft)}
}
