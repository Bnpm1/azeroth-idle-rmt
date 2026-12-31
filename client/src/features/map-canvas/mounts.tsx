import {useEffect,useRef} from 'react'
import {mountTitleIndex} from '../../../../shared/legacy'
import {c} from '../../../session'

import type {MountStyle as Style} from '../../../../shared/map'
const trails=["#78f8ff","#ff9e3f","#da8bff"]
// One 48×36 surface per mount and gait phase. The silhouette, armour,
// wings and markings remain pixel-aligned when scaled on the field.
const cache=new Map<number,HTMLCanvasElement>()
const coats=[
  ['#572d25','#ab5d36','#e7aa6e'],['#263646','#647f97','#def2fd'],
  ['#883820','#f68b26','#fff5ce'],['#623926','#b37e45','#fff1c6'],
  ['#234037','#44a575','#bbf6aa'],['#581421','#c23c39','#ffac57'],
  ['#35247c','#627feb','#b6fffe']
]
function frame(id:number,phase:number,style?:Style){
  const astral=style?.astralMount&&!style.hideAstral,armor=style?.armor&&!style.hideArmor
  const key=id*4+phase+(astral?32:0)+(armor?64:0)
  const old=cache.get(key)
  if(old)return old
  const canvas=document.createElement('canvas')
  canvas.width=48;canvas.height=36
  const g=canvas.getContext('2d')!
  const [dark,coat,light]=astral?['#282157','#a052dd','#71fcff']:coats[id]
  const ink='#100e19',gold='#ffd26f'
  const box=(x:number,y:number,w:number,h:number,color:string)=>{g.fillStyle=color;g.fillRect(x,y,w,h)}
  function line(x:number,y:number,u:number,v:number,size:number,color:string){
    const n=Math.max(Math.abs(u-x),Math.abs(v-y),1)
    for(let i=0;i<=n;i++)box(Math.round(x+(u-x)*i/n),Math.round(y+(v-y)*i/n),size,size,color)
  }
  const stride=[0,2,0,-2][phase]
  for(const x of [14,29])for(const far of [1,0]){
    const dx=(far?-1:1)*(x===14?1:-1)*stride
    const foot=x+dx*2+(far?-2:1),height=31-far-(dx<0?2:0)
    line(x,23,foot,height,4,ink)
    line(x+1,23,foot+1,height,2,far?dark:coat)
    box(foot,height,5,2,ink)
    box(foot+1,height-1,3,1,gold)
  }
  for(const [width,color] of [[5,ink],[3,dark],[1,light]] as const){
    const a=(5-width)/2,y=id===0?27:15+stride
    line(13+a,18+a,7+a,20+a,width,color)
    line(7+a,20+a,2+a,y+a,width,color)
    if(id>=4)line(2+a,y+a,4+a,11+a,width,color)
  }
  if(id>=3){
    const lift=[0,-3,0,4][phase]
    for(let i=0;i<6;i++){
      const x=2+i*3,y=3+lift+i*2
      line(20,18,x,y,4,ink)
      line(20,18,x+1,y+1,2,i%2?light:coat)
      if(id>3&&i<5)line(x+2,y+3,x+3,y+8,2,dark)
    }
    line(20,18,14,6+lift,2,gold)
    line(14,6+lift,2,3+lift,1,light)
  }
  box(11,17,24,10,ink);box(13,16,20,12,ink)
  box(12,18,22,8,dark);box(14,17,18,8,coat);box(13,19,3,5,coat)
  line(28,18,33,id===0?8:13,7,ink)
  line(29,19,34,id===0?9:14,5,coat)
  box(15,17,13,3,light)
  if(id===2)for(const x of [15,18,26,29,32])line(x,17,x-2,22,1,ink)
  if(id===0)for(let i=0;i<5;i++)line(34-i,8+i*2,30-i,11+i*2,2,dark)
  if(id===1)for(let i=0;i<4;i++)line(34,16+i,28+i,12+i*3,2,light)
  if(id>=4)for(let i=0;i<4;i++)line(14+i*5,17,12+i*5,14,2,gold)
  box(18,16,10,9,ink);box(19,17,8,7,'#942d39')
  box(19,23,8,1,gold);box(22,20,2,2,gold);box(18,16,10,2,dark)
  const y=id===0?7:id===2?15:12
  if(id>=4||id===3){
    line(36,y+1,30,y-6,3,ink);line(36,y+1,31,y-5,1,gold)
    line(38,y,36,y-6,2,light)
  }else{
    line(35,y,33,y-4,3,ink);line(39,y,38,y-3,2,dark)
  }
  box(33,y,9,8,ink);box(37,y+4,9,5,ink)
  box(34,y+1,7,6,id===3?light:coat);box(38,y+5,7,3,id===3?gold:light)
  box(38,y+2,4,2,ink);box(39,y+2,1,1,id>3?gold:'#c4ffff')
  box(44,y+5,2,2,ink)
  if(id===2||id===5){box(39,y+8,1,3,light);box(43,y+8,1,2,light)}
  line(32,y+6,36,y+10,2,gold)
  if(armor){
    for(const x of [12,27]){
      box(x,17,7,7,ink);box(x+1,18,5,5,gold);box(x+1,19,5,2,'#a0592e')
      box(x+2,19,2,2,light);box(x+2,23,3,2,gold)
    }
    box(33,y,9,2,gold);box(34,y+2,2,4,gold);box(37,y,2,2,'#fff8cc')
  }
  if(id===6||astral)for(const [x,v] of [[6,6],[42,4],[11,12],[4,24]]){
    box(x-1,v,3,1,light);box(x,v-1,1,3,light)
  }
  cache.set(key,canvas)
  return canvas
}
export function drawMount(g:CanvasRenderingContext2D,id:number,x:number,y:number,step=0,left=false,style?:Style,trail=-1){
  if(!coats[id])return
  g.save()
  g.imageSmoothingEnabled=false
  g.translate(Math.round(x),Math.round(y))
  if(left)g.scale(-1,1)
  const tier=mountTitleIndex(style?.renown??0)
  if(tier>=0){
    g.strokeStyle=['#95cfdd','#8afcc2','#cf94ff','#ffdc71'][tier]
    g.lineWidth=2
    g.beginPath();g.ellipse(0,-6,34,5,0,0,2*Math.PI);g.stroke()
    for(let i=0;i<=tier;i++)g.strokeRect(-26+i*14,-13-(i+step)%4,2,2)
  }
  if(trails[trail]){
    g.fillStyle=trails[trail]
    for(let i=0;i<13;i++){
      const n=(i+step)%13
      g.globalAlpha=1-n/16
      g.fillRect(-15-n*2,-6-(n*n+step*2)%17,i%3+2,3)
    }
  }
  g.globalAlpha=1
  g.drawImage(frame(id,step%4,style),-48,-68,96,72)
  g.restore()
}
export function Mount({id,style,trail}:{id:number,style?:Style,trail?:number}){
  const ref=useRef<HTMLCanvasElement>(null)
  useEffect(()=>{
    const ctx=ref.current?.getContext('2d')
    if(ctx){ctx.clearRect(0,0,96,72);drawMount(ctx,id,48,68,0,false,style,trail)}
  },[id,style,trail])
  return <canvas ref={ref} width={96} height={72} aria-label={c.mounts[id]}/>
}
