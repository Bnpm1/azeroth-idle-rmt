// Nested adoption samples preserve the original 80% groups and do not
// consume a draw from combat or capture RNG.
const ranks=[0,4,6,2,8,5,1,3,7,9]
export const wardRank=(group:number)=>ranks[group%ranks.length]
export const adoptionRates=[30,50,70,80]
export const optsIn=(group:number,rate:number)=>wardRank(group)*10<rate
export const needsSecondRun=(group:number)=>optsIn(group,80)&&!optsIn(group,30)
