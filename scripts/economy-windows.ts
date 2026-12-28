import type {World90} from './long-run'

// Sensitivity with all other flows held fixed. No claim that players have
// actually reached maximum prestige or will keep hunting at the same pace.
export function economyWindows(days:World90['daily']){
  return days.slice(29).map((last,i)=>{
    const rows=days.slice(i,i+30)
    const sum=(key:keyof Omit<typeof last,'profiles'>)=>
      rows.reduce((n,d)=>n+d[key],0)
    const issued=sum('issued'),burned=sum('burned')
    const permanent=sum('prestige')+sum('bond')+sum('expansion')+sum('mount')+sum('armor')+sum('astralMount')+sum('guild')
    const essential=sum('upkeep')+sum('temple')+sum('training')+sum('fees')+sum('potions')+sum('orbs')
    return {start:i+1,end:i+30,ratio:issued/burned,withoutPermanent:issued/(burned-permanent),
      withoutLegacy:issued/essential,vipF2P:last.profiles[1].average/last.profiles[0].average,
      fragments:sum('fragments'),usedFragments:sum('usedFragments'),rolls:sum('rolls')}
  })
}
