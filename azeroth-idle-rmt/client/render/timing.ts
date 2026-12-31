import type {Sample} from './feed'
export const hitAt=300,healAt=410,strikeAt=500,revealAt=760,endAt=995
export function active(sample:Sample|undefined,zone:number,dt:number){
  return sample?.beat.zone===zone&&dt>=0&&dt<endAt?sample.beat:null
}
export function allyLife(hp:number,beat:Sample['beat']|null,dt:number){
  if(!beat)return hp
  return hp+(dt<hitAt?beat.received:0)-(dt<healAt?beat.healed:0)
}
export function enemyLife(hp:number,beat:Sample['beat']|null,dt:number){
  return Math.max(0,hp-(beat&&dt>=strikeAt?beat.dealt:0))
}
