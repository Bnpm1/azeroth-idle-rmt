import {scenery} from './scenery'
import type {Surface} from './core'

export function landscape(s:Surface,zone:number,foreground=false){
  const {w,h,ctx,bank,time,mode}=s
  const sheet=bank.get('/pixel/zone-'+zone+'.png')
  if(!sheet){
    if(!foreground){ctx.fillStyle='#14233a';ctx.fillRect(0,0,w,h)}
    return
  }
  const t=mode==='Reduzido'?0:time/1000
  const y=h===270?0:74
  for(let layer=foreground?4:0;layer<(foreground?5:4);layer++){
    const offset=Math.round(Math.sin(t/7)*[0,2,5,0,8][layer])
    ctx.drawImage(sheet,(512-w)/2+offset,y+270*layer,w,h,0,0,w,h)
    if(layer===2)scenery(s,zone,(512-w)/2+offset,y)
  }
  if(foreground)return weather(s,zone)
  const snow=zone>=13&&zone<=15
  const ash=zone===7||zone===9||zone===19
  const fel=zone===10||zone===12||zone===20
  // Low contrast reflected light at ground level, below the actors.
  const glow=snow?'#6bcaff':ash?'#ff7731':fel?'#92ff44':zone===18?'#ca8dff':'#ffe19b'
  ctx.fillStyle=glow
  for(let i=0;i<6;i++){
    ctx.globalAlpha=.012+i*.004
    ctx.fillRect(0,h-98+i*5,w,58-9*i)
  }
  ctx.globalAlpha=1
  if(!t)return
  if(snow||ash||fel||zone===18){
    const n=mode==='Econômico'?26:mode==='Completo'?68:42
    for(let i=0;i<n;i++){
      const near=i%4===0
      const speed=(near?23:13)+i%8
      const phase=(t*speed+i*71)%h
      const py=Math.floor(snow?phase:h-phase)
      const x=Math.floor((w+27*Math.sin(t*.5+i)+i*67+(snow?7*t:0))%w)
      ctx.fillStyle=snow?'#dbfaff':ash?'#ffbf60':fel?'#afff4b':'#ffcfff'
      ctx.globalAlpha=(near ? .92 : .56)*Math.sin(phase/h*Math.PI)
      ctx.fillRect(x,py,near?2:1,ash&&near?3:1)
      if(zone===18&&near){ctx.fillRect(x-1,py,4,1);ctx.fillRect(x,py-2,1,5)}
    }
    ctx.globalAlpha=1
    return
  }
  const color=['#fffcb0','#ffbe74','#dcffbb','#baffff'][zone%4]
  for(let i=0;i<(mode==='Econômico'?6:24);i++){
    ctx.fillStyle=color
    const x=Math.round(w/2+Math.cos(i*27+t*.25)*w*.48)
    const py=Math.round(141-y+Math.sin(i*17+t*.35)*34)
    ctx.fillRect(x,py,1+(i%6===0?1:0),1)
  }
}

// Distant motes are painted in the scenery pass. Keep drifting debris near the
// borders so it never crosses the combat text or the middle of the formation.
function weather(s:Surface,zone:number){
  const {ctx,w,h,mode}=s
  if(mode==='Reduzido')return
  const time=s.time/1000
  const grove=[0,2,4,11].includes(zone)
  const dust=[1,3,6,17].includes(zone)
  const runes=zone===18||zone===22
  const marsh=zone===5||zone===8
  ctx.save()
  for(let i=0;i<(mode==='Econômico'?4:10);i++){
    const speed=7+i%5,edge=i%2?w-46:20
    const x=edge+Math.round(14*Math.sin(time*.9+i*2)+i*2)
    const y=Math.floor((i*69+time*speed)%h)
    ctx.globalAlpha=.48*Math.sin(Math.PI*y/h)
    if(grove){
      ctx.fillStyle=i%3?'#b7bf53':'#f9db7a'
      ctx.fillRect(x,y,3,2)
      ctx.fillRect(x+2,y+Math.sign(Math.cos(time*3+i)),2,1)
    }else if(dust||marsh){
      ctx.fillStyle=marsh?'#9bc997':'#ffd68c'
      ctx.globalAlpha*=.32
      ctx.fillRect((x+Math.floor(time*speed*2))%w,h-29-i*6,24+i*4,2)
    }else if(runes){
      ctx.fillStyle=zone===22?'#85e6ff':'#dfabff'
      ctx.fillRect(x,h-y,5,1)
      ctx.fillRect(x+2,h-y-2,1,5)
    }else{
      ctx.fillStyle=zone>=13&&zone<=15?'#bbeaff':zone===12||zone===20?'#c4fa67':'#ffbd6b'
      ctx.fillRect(x,zone>=13&&zone<=15?y:h-y,2,3)
    }
  }
  ctx.restore()
}
