import balance from './data/balance-config.json'

// One-based index of the XP-bearing kill in the current UTC day.
export function dailyXPFactor(kill:number,curve=balance.progression){
  if(kill<=curve.fullKills)return 1
  const extra=kill-curve.fullKills
  if(extra>=curve.taperKills)return curve.tail
  return 1-(1-curve.tail)*extra/curve.taperKills
}
