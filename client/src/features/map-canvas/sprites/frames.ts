export const rows={south:0,west:1,east:2,north:3,attack:4} as const
export type Facing=0|1|2|3
export function facing(dx:number,dy:number,previous:Facing):Facing{
  if(!dx&&!dy)return previous
  if(Math.abs(dx)>Math.abs(dy))return dx<0?rows.west:rows.east
  return dy<0?rows.north:rows.south
}

export function frameRect(width:number,height:number,row:number,column:number,external=true){
  const frameWidth=Math.floor(width/4),frameHeight=Math.floor(height/(external?5:1))
  return {frameWidth,frameHeight,sx:(column%4)*frameWidth,sy:external?row*frameHeight:0}
}
