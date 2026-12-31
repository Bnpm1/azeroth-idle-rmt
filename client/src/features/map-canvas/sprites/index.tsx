import {frameRect,type Facing} from './frames'
import {swapRamps} from './hsl'
import {cel,unit} from './art'
import {useEffect,useRef} from 'react'
import {c} from '../../../../session'

export function swap(bytes:Uint8ClampedArray,normal:number[],shiny:number[]){
  const colors=new Map(normal.map((rgb,i)=>[rgb,shiny[i]]))
  for(let i=0;i<bytes.length;i+=4){
    if(!bytes[i+3])continue
    const rgb=colors.get(bytes[i]<<16|bytes[i+1]<<8|bytes[i+2])
    if(rgb===undefined)continue
    bytes[i]=rgb>>16
    bytes[i+1]=rgb>>8&255
    bytes[i+2]=rgb&255
  }
}
export function palette(id:number,shiny=false){
  const def=c.heroes[id]??c.heroes[0]
  return (shiny?def.shinyPalette:def.normalPalette).map(hex=>parseInt(hex.slice(1),16))
}
export function tintPixels(bytes:Uint8ClampedArray,id:number){
  swapRamps(bytes,palette(id),palette(id,true))
}

// Procedural cels encode shadows as explicit indices, separate from the PNG ramps.
export function colors(id:number,shiny=false){
  const [cloth,trim]=palette(id,shiny)
  const dark=(rgb:number)=>(rgb&0xfefefe)>>1
  const shades=[cloth,trim,dark(cloth),dark(trim),dark(trim)+0x808080]
  const highlight=((shades[0]&0xfefefe)>>1)+0x787878
  return [0,0x171427,...shades,0xe7a477,0xfff8d9,0xef4742,0x8dbc54,0x59b1c4,0x603b32,0xc0d5df,0x536079,0xc98960,0xba783f,0x2e2530,highlight,0xb6da77,0x96dcec,0x4a6b38,0x26546b]
}
function pixelSheet(id:number){
  const sheet=document.createElement('canvas')
  sheet.width=unit*4
  sheet.height=unit
  const g=sheet.getContext('2d')!
  const colorsByIndex=colors(id)
  for(let step=0;step<4;step++){
    const image=g.createImageData(unit,unit)
    cel(id,step).forEach((index,i)=>{
      if(!index)return
      const rgb=colorsByIndex[index]
      image.data.set([rgb>>16,rgb>>8&255,rgb&255,255],4*i)
    })
    g.putImageData(image,unit*step,0)
  }
  return sheet
}
function recolor(sheet:HTMLCanvasElement,id:number,external=false){
  const alt=sheet.cloneNode() as HTMLCanvasElement
  const g=alt.getContext('2d')!
  g.imageSmoothingEnabled=false
  g.drawImage(sheet,0,0)
  const pixels=g.getImageData(0,0,alt.width,alt.height)
  if(external)tintPixels(pixels.data,id)
  else swap(pixels.data,colors(id),colors(id,true))
  g.putImageData(pixels,0,0)
  return alt
}
declare const __SPRITE_PATHS__:Record<number,string>
const paths=typeof __SPRITE_PATHS__==='undefined'?{}:__SPRITE_PATHS__
const pathFor=(id:number)=>paths[id]
function load(id:number){
  const base=pixelSheet(id)
  const path=pathFor(id)
  const record={base,alt:recolor(base,id),ready:new Image(),external:false}
  const image=record.ready
  image.onload=()=>{
    const external=path.startsWith('/sprites/heroes/')
    const {frameWidth,frameHeight}=frameRect(image.width,image.height,0,0,external)
    if(!frameWidth||!frameHeight)return
    const sheet=document.createElement('canvas')
    sheet.width=image.width
    sheet.height=image.height
    const ctx=sheet.getContext('2d')!
    ctx.imageSmoothingEnabled=false
    ctx.drawImage(image,0,0)
    record.external=external
    record.alt=recolor(sheet,id,true)
    record.base=sheet
  }
  if(path)image.src=path
  return record
}
const cache=new Map<number,ReturnType<typeof load>>()
function sprite(id:number){
  if(!cache.has(id))cache.set(id,load(id))
  return cache.get(id)!
}
export function draw(g:CanvasRenderingContext2D,id:number,shiny:boolean,x:number,y:number,size:number,step=0,row:Facing|4=0,flip=false){
  const record=sprite(id)
  const sheet=shiny?record.alt:record.base
  const {frameWidth:w,frameHeight:h,sx,sy}=frameRect(sheet.width,sheet.height,row,step,record.external)
  const scale=size/Math.max(w,h),dw=w*scale,dh=h*scale
  g.save()
  g.imageSmoothingEnabled=false
  if(shiny){
    g.fillStyle='#fff2ac'
    for(const side of [-1,1]){
      const a=Math.round(x+side*size*.42),b=Math.round(y-size*(side===1?.72:.32))
      g.fillRect(a-3,b,8,2)
      g.fillRect(a,b-3,2,8)
    }
  }
  if(flip&&record.external){g.translate(2*Math.round(x),0);g.scale(-1,1)}
  g.drawImage(sheet,sx,sy,w,h,Math.round(x-dw/2),Math.round(y-dh),dw,dh)
  g.restore()
}
export function Sprite({id,shiny}:{id:number,shiny:boolean}){
  const ref=useRef<HTMLCanvasElement>(null)
  useEffect(()=>{
    const ctx=ref.current!.getContext('2d')!
    ctx.imageSmoothingEnabled=false
    const paint=()=>{ctx.clearRect(0,0,96,96);draw(ctx,id,shiny,48,92,88)}
    paint()
    const image=sprite(id).ready
    image.addEventListener('load',paint)
    return ()=>image.removeEventListener('load',paint)
  },[id,shiny])
  return <canvas aria-label={(c.heroes[id]?.name??c.starter)+(shiny?' '+c.variantName:'')} width={96} height={96} ref={ref} data-sprite={pathFor(id)} className={shiny?'astral':''}/>
}
