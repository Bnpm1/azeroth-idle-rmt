import {mapSize} from '../../../../shared/map'
import {c} from '../../../session'

export function terrain(zone:number){
  const canvas=document.createElement('canvas')
  canvas.width=mapSize.x
  canvas.height=mapSize.y
  const g=canvas.getContext('2d')!
  let seed=zone+351
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  const forest=[0,2,4,5,8,11,12].includes(zone)
  const ruins=[9,16,17,18,20,21,22].includes(zone)
  const fire=[7,9,10,19].includes(zone)
  const ice=[13,14,15,22].includes(zone)
  const color='#'+c.biomes[zone]
  function block(fill:string,x:number,y:number,w:number,h:number){
    g.fillStyle=fill
    g.fillRect(Math.floor(x),Math.floor(y),w,h)
  }
  block(color,0,0,canvas.width,canvas.height)
  for(let y=0;y<canvas.height;y+=32)for(let x=0;x<canvas.width;x+=32){
    const path=Math.abs(y-464-75*Math.sin(x/152+zone))<49||Math.abs(x-800-88*Math.cos(y/127))<48
    if(path)block(ice?'#cee2f655':'#e2ae6755',x,y,32,32)
    else if(random()<.36)block('#12143315',x,y,32,32)
    for(let i=0;i<7;i++)block(random()<.5?'#10162d26':'#fff7b82b',x+random()*30,y+random()*30,2+Math.floor(random()*6),2)
    if(path||random()>.12)continue
    block('#10152555',x-16,y,42,9)
    if(forest){
      block('#452b29',x-5,y-32,10,34)
      for(let j=0;j<3;j++){
        const w=24-j*6
        block('#11262d',x-w,y-32-j*14,w*2,20)
        block(color,x-w+3,y-35-j*14,w*2-6,16)
        block('#e2ed8438',x-w+3,y-35-j*14,w,6)
      }
    }else if(ruins){
      block('#202037',x-10,y-48,20,50)
      for(let j=1;j<=4;j++)block('#918499',x-8,y-12*j,9,10)
      block('#c0ab97',x-14,y-53,28,8)
      block(fire?'#ff753a':'#77e5ff',x+2,y-36,3,19)
    }else{
      for(let j=0;j<5;j++){
        const w=15-j*3
        block('#24243a99',x-w,y-6*j,w*2,6)
        block(fire?'#ff712c':ice?'#c9efff':'#f0b175',x-w,y-6*j,w,4)
      }
    }
  }
  return canvas
}
