import {atlasUrl,drawPose,finaleUrl,passageUrl} from './atlas'
import {cadence,idleLift} from './motion'
import catalog from '../../shared/data/azeroth-catalog.json'
import actors from './actors.json'
import type {Surface} from './core'
import type {Hero} from '../session'

const rigs:Record<string,{file:string,size:number,cast:boolean}>=actors
export const large=(species:number)=>rigs[species].size>=80
export const cast=(species:number)=>rigs[species].cast
export const lengths=[4,6,6,2,6]
export function formation(w:number,h:number,index:number,count:number){
  const near=w===320?128:184
  const row=index%3
  const x=near-(index>=3?(w===320?64:80):0)-(row===0?0:20)
  // Leave room below the third rank for both the cast and the life bar.
  const spacing=h===180?48:54
  return {x,y:h-68+(count===1||row===0?0:row===1?-spacing:spacing)}
}
export function duration(hero:Hero){
  return Math.max(285,500-hero.stats[3]*1.5)
}

export function unit(s:Surface,id:number,shiny:boolean,x:number,y:number,enemy:boolean,row:number,progress:number,flash=false,lift=0,classic=false,span=660){
  const {bank,ctx,mode,time}=s
  const rig=rigs[id]
  const small=rig.size>=96&&!enemy
  const size=small?48:rig.size
  const supplied=catalog.heroes[id]?.sprite
  const atlas=supplied?bank.get(atlasUrl(id,shiny,classic)):null
  const finales=supplied&&!classic&&mode!=='Reduzido'?bank.get(finaleUrl(id,shiny)):null
  const passage=supplied&&!classic&&mode!=='Reduzido'?bank.get(passageUrl(id,shiny)):null
  const src=atlas?null:bank.get('/pixel/'+rig.file+(small?'-ally':'')+(shiny?'-astral':'')+'.png')
  if(supplied&&!atlas&&(row===1||row===2))row=0
  if(!atlas&&row===5)row=0
  const frame=mode==='Reduzido'?0:row===0?Math.floor(time/cadence(id)+id+2)%4:
    Math.min(lengths[row]-1,Math.max(0,Math.floor(progress*lengths[row])))
  if(mode==='Reduzido')row=0
  ctx.save()
  ctx.translate(Math.round(x),Math.round(y))
  ctx.fillStyle='#080e1bc4'
  const half=enemy&&rig.size===80?26:size>>2
  ctx.fillRect(-half,-2,2*half,4)
  ctx.fillRect(3-half,-3,2*half-6,6)
  ctx.translate(0,lift+(row===0&&mode!=="Reduzido"&&atlas?idleLift(id,time):0))
  if(!atlas&&enemy&&rig.size===80)ctx.scale(2,2)
  if(enemy&&catalog.heroes[id]?.rarity>=4){
    const tint=shiny?'#8afffa':catalog.heroes[id].normalPalette[1]
    ctx.fillStyle=tint
    for(let i=0;i<18;i++){
      const angle=i*Math.PI/9+(mode==='Reduzido'?0:time/2600)
      ctx.fillRect(Math.round(Math.cos(angle)*half),Math.round(Math.sin(angle)*4),2,1)
    }
  }
  if(enemy!==(id===80&&(classic||!atlas)))ctx.scale(-1,1)
  if(shiny){
    ctx.fillStyle='#83fff7'
    for(let i=0;i<4;i++){
      const a=i*1.57+(mode==='Reduzido'?0:time/700)
      ctx.fillRect(Math.round(Math.cos(a)*half),Math.round(Math.sin(a)*half)-half,2,2)
    }
  }
  if(atlas||src){
    if(flash&&mode!=='Reduzido')ctx.filter=enemy?'brightness(2)':'sepia(1) saturate(4) hue-rotate(315deg)'
    if(atlas)drawPose(s,atlas,id,row,progress,enemy&&large(id)?1:.5,undefined,span,finales,passage,classic)
    else if(src)ctx.drawImage(src,frame*size,row*size,size,size,-size/2,-size,size,size)
  }else{
    const portraits=bank.get('/pixel/portraits.png')
    if(portraits)ctx.drawImage(portraits,(id+1)%12*48,(Math.floor((id+1)/12)+(shiny?8:0))*48,48,48,-24,-48,48,48)
  }
  ctx.restore()
}
