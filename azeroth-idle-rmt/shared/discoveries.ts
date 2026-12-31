type Find={shiny:boolean,p:number,rarity:number,score:number}
export function distinction(d:Find){
  return d.shiny?4:d.p===5?3:d.rarity===5?2:d.score>=8.5?1:0
}
export function priority(d:Find){
  return distinction(d)*100+d.score
}
