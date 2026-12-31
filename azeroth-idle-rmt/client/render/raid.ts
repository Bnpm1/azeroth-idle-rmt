import type {Surface} from './core'
import {spellColor} from './signatures'
import {hitAt,strikeAt} from './timing'

export function breakPoint(before:number,after:number,max:number){
  return [0,.25,.5,.75].some(f=>before>max*f&&after<=max*f)
}

// Ellipses follow the ground plane. All geometry stays in whole canvas pixels.
export function raid(s:Surface,id:number,astral:boolean,x:number,y:number,tx:number,ty:number,
  dt:number,broken:boolean,dead:boolean){
  if(s.mode==='Reduzido')return
  const {ctx}=s
  const color=spellColor(id,astral)
  const sparse=s.mode==='Econômico'
  const impact=dt-strikeAt
  const frost=id===80||id===81
  const fire=id===82||id===84||id===88||id===89
  ctx.save()
  function ring(cx:number,cy:number,r:number,alpha:number){
    ctx.globalAlpha=alpha
    ctx.fillStyle=color
    for(let i=0;i<96;i+=sparse?4:1){
      const a=i*Math.PI/48
      ctx.fillRect(Math.round(cx+r*Math.cos(a)),Math.round(cy+r*.22*Math.sin(a)),i%8?2:3,i%8?1:3)
    }
  }
  omen(s,id,astral,x,y,tx,ty,dt/hitAt)
  if(dt<hitAt)ring(tx,ty,34-18*dt/hitAt,.95)
  const age=(dt-hitAt)/310
  if(age>=0&&age<1){
    ring(tx,ty,16+age*42,1-age)
    for(let j=-3;j<=3;j++){
      const t=age-Math.abs(j)*.09
      if(t<0)continue
      const height=Math.round((j%2?22:14)*Math.sin(t*Math.PI))
      ctx.globalAlpha=1-age*.8
      for(let k=0;k<height;k+=2){
        const offset=frost?j*k*.23:fire?Math.sin(k*.45+j+age*6)*3:j*k*.12
        ctx.fillStyle=k>height-4?'#fff6d6':color
        ctx.fillRect(Math.round(tx+j*11+offset),ty-3-k,frost?Math.ceil(5-4*k/height):3,2)
      }
    }
  }
  if(impact>=0&&broken){
    const t=Math.min(1,impact/(dead?430:280))
    ring(x,y,25+t*65,1-t)
    if(!sparse&&t<1){
      ctx.globalAlpha=1-t*t
      for(let j=0;j<18;j++){
        const a=j*2.4
        const r=(j%3+3)*10*t
        ctx.fillStyle=j%3?color:'#fffad9'
        ctx.fillRect(Math.round(x+Math.cos(a)*r),Math.round(y-38+Math.sin(a)*r-27*t+40*t*t),2,4)
      }
    }
  }
  ctx.restore()
}

// Back plane only. The actors, life bars and floating text stay above the spell.
export function omen(s:Surface,id:number,astral:boolean,x:number,y:number,tx:number,ty:number,phase:number){
  if(s.mode==='Reduzido'||phase<0||phase>=1.8)return
  const {ctx}=s
  const ink=spellColor(id,astral)
  const sparse=s.mode==='Econômico'
  const rise=Math.min(1,phase)
  const release=Math.max(0,phase-1)/.8
  const arc=Math.sin(Math.PI*release)
  const white=astral?'#faffff':'#fff4cd'
  ctx.save()
  ctx.globalAlpha=(.28+.66*rise)*(1-release*release)
  function pixel(px:number,py:number,w=2,h=2,color=ink){
    ctx.fillStyle=color
    ctx.fillRect(Math.round(px),Math.round(py),Math.round(w),Math.round(h))
  }
  function ray(ax:number,ay:number,bx:number,by:number,width=2,color=ink){
    const steps=Math.ceil(Math.max(Math.abs(ax-bx),Math.abs(ay-by))/width)
    for(let i=0;i<=steps;i++){
      const t=i/(steps||1)
      pixel(ax+(bx-ax)*t,ay+(by-ay)*t,width,width,color)
    }
  }
  const count=sparse?3:5
  switch(id){
    case 80: // Ice advances in staggered, slanted spires.
      for(let i=0;i<count;i++){
        const px=x-28-(x-tx)*(i/count)
        const h=Math.max(0,Math.min(1,(rise-i/count)*4))*(26+i*6)*(1-release)
        if(!h)continue
        ray(px,y,px-12,y-h,4)
        ray(px+5,y,px-12,y-h,2,white)
        ray(px-4,y,px-12,y-h,2,'#457abe')
      }
      break
    case 81: // Ice chains spiral into the marked position.
      for(let i=0;i<16;i++){
        const a=i*Math.PI/8+phase*2,r=10+40*(1-rise)+release*36
        const px=tx+Math.cos(a)*r,py=ty-32+Math.sin(a)*r*.67
        pixel(px,py,3,5)
        pixel(px+1,py+1,1,3,white)
      }
      break
    case 82:
      for(let j=-2;j<=2;j++){
        const px=tx+j*19,h=(13+Math.abs(j)*6)*rise+arc*52
        ray(px-10,ty,px+10,ty-2,3,astral?'#458ac9':'#f17428')
        for(let k=0;k<h;k+=4){
          const dx=Math.sin(k*.14+j+phase*6)*4
          pixel(px+dx,ty-k,5,4)
          pixel(px+dx+1,ty-k,2,3,white)
        }
      }
      break
    case 83:case 84: // Archimonde's falling infernals and Kil'jaeden's fan of fire.
      for(let i=0;i<count;i++){
        const t=Math.min(1,phase*(id===83?1.4:1.7)-i*.14)
        if(t<=0)continue
        const px=tx+(i-2)*21,ox=id===83?px+47:x,oy=id===83?2:y-67
        const hx=ox+(px-ox)*t,hy=oy+(ty-oy)*t
        ray(hx,hy,hx+(ox-px)*.17,hy+(oy-ty)*.17,3)
        pixel(hx-2,hy-2,7,7)
        pixel(hx,hy,3,3,white)
      }
      break
    case 85:
      for(const sign of [-1,1]){
        const r=43*rise
        ray(tx-r,ty-33-sign*r,tx+r,ty-33+sign*r,3)
        ray(tx-r*.8,ty-33-sign*r*.8,tx+r*.8,ty-33+sign*r*.8,1,white)
      }
      break
    case 86:
      for(const sign of [-1,1])for(let i=0;i<28;i++){
        const t=i/28,px=tx+(x-tx)*t
        pixel(px,ty-23-21*t+sign*Math.sin(t*9-phase*7)*14,3,3,i%5?ink:white)
      }
      break
    case 87:
      for(let i=0;i<count;i++){
        const px=x-(x-tx)*rise+i*13,py=y-65+14*Math.sin(i+phase*5)
        const wing=7*Math.sin(i+phase*11)
        ray(px,py,px-7,py+wing,2,'#16122d')
        ray(px,py,px+7,py+wing,2,'#16122d')
        pixel(px,py)
      }
      break
    case 88:
      for(let i=0;i<22;i++){
        const t=i/22,px=x-25+(tx-x+25)*t*rise,py=y-46+23*t
        const h=(3+t*19)*(1-release)
        const edge=h*(.73+.26*Math.sin(i*2+phase*10))
        pixel(px,py-edge,6,edge*2,astral?'#544fbc':'#c74a2e')
        pixel(px,py-edge*.72,6,edge*1.45)
        pixel(px,py-h*.25,6,h*.48,white)
        if(i%3===0)pixel(px-2,py-edge-4-4*Math.sin(i+phase*7),2,3)
      }
      break
    case 89:case 91:
      for(let i=0;i<(sparse?10:22);i++){
        const a=i*2.4+phase*2,r=16+i*1.6
        const px=tx+Math.cos(a)*r,py=ty-6-(phase*55+i*11)%84
        if(id===89)ray(px,py,px+4,py+8,3)
        else {pixel(px,py,6,2);pixel(px+2,py-2,2,6)}
        pixel(px+2,py,2,2,white)
      }
      break
    case 90:
      for(let i=-2;i<=2;i++){
        const px=tx+i*23,py=ty-52-10*(i%2)
        const gap=rise*8
        for(const sign of [-1,1]){
          ray(px-10,py,px,py+sign*gap)
          ray(px,py+sign*gap,px+10,py)
        }
        pixel(px-1,py-gap*.5,3,gap,white)
      }
      break
    case 66:
      for(const sign of [-1,1]){
        const base=tx+sign*(52-rise*26),top=ty-54*rise
        ray(base,ty,base+sign*8,top+16,5)
        ray(base+sign*8,top+16,base-sign*13,top,4)
        ray(base+sign*6,top+16,base-sign*13,top,1,white)
      }
  }
  ctx.restore()
}

// Crown heights, read from the centre outwards. Negative entries hang
// from the vault instead of emerging from the ground.
const crowns:Record<number,number[]>={
  66:[32,49,82,57,25],80:[116,68,95,54,78],81:[-88,-51,-76,-38,-63],
  82:[112,74,36,67,28],83:[-33,-64,-92,-68,-39],84:[50,78,106,72,91],
  85:[30,48,66,94,118],86:[94,38,83,32,71],87:[-109,-89,-69,-49,-29],
  88:[109,43,68,97,58],89:[42,68,106,83,35],90:[-61,52,-83,78,-108],91:[38,57,76,95,114]
}
export function bossEntrance(s:Surface,id:number,astral:boolean,x:number,y:number,ms:number){
  if(ms<0||ms>=460||s.mode==='Reduzido')return
  const {ctx,w,h}=s,t=ms/460
  ctx.save()
  ctx.fillStyle='#080618'
  ctx.globalAlpha=.42*(1-t)
  ctx.fillRect(0,0,w,h)
  ctx.fillStyle=spellColor(id,astral)
  const profile=crowns[id]
  for(let i=-4;i<=4;i++){
    const k=Math.abs(i),column=profile[k]
    const pulse=Math.sin(Math.PI*Math.max(0,(t-k*.048)/(1-k*.048)))
    ctx.globalAlpha=.74*pulse
    const height=Math.round(Math.abs(column)*pulse)
    const px=x+i*13,tip=column<0?height:y-height
    ctx.fillRect(px,column<0?0:tip,2,height)
    for(let j=-3;j<=3;j++){
      const half=3-Math.abs(j)
      ctx.fillRect(px-half,tip+j,2*half+2,1)
    }
  }
  ctx.restore()
}

// Only a broken life segment opens the shock wave. Lethal hits pull the
// remaining light upwards, leaving the capture orb visible in front.
export function fracture(s:Surface,id:number,astral:boolean,x:number,y:number,ms:number,dead:boolean){
  if(s.mode==='Reduzido'||ms<0||ms>= (dead?430:210))return
  const {ctx}=s
  const t=ms/(dead?430:210),color=spellColor(id,astral)
  ctx.save()
  for(const dir of [-1,1]){
    for(let i=0;i<8;i++){
      const r=Math.round((20+i*6)*Math.sqrt(t))
      ctx.fillStyle=i===7?'#fff6cc':color
      ctx.globalAlpha=(1-t)*.88
      ctx.fillRect(x+dir*r,y+4+((id+i*13)%5),5,2)
    }
  }
  if(dead){
    for(let i=0;i<(s.mode==='Econômico'?8:24);i++){
      const a=i*2.4+id+t*2,r=(1-t)*44
      ctx.globalAlpha=Math.sin(t*Math.PI)
      ctx.fillStyle=i%4?color:'#fffbed'
      ctx.fillRect(x+Math.round(Math.sin(a)*r),y-Math.round(t*97+Math.cos(a)*r*.55+12),2,3+i%6)
    }
  }
  ctx.restore()
}
