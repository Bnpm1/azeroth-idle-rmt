import {drawMount} from './mounts'
import {mountTitleIndex,titleIndex} from '../../../../shared/legacy'
import {mapClock} from './clock'
import {mapSize,routes,type Position} from '../../../../shared/map'
import {b,c,fmt,type Live} from '../../../session'
import {facing,rows,type Facing} from './sprites/frames'
import {draw} from './sprites'
import {terrain} from './terrain'

const clamp=(x:number,limit:number)=>Math.max(0,Math.min(limit,x))
const rare=(target:{id:number,p?:number,shiny:boolean})=>target.shiny||target.p===5||c.heroes[target.id].rarity>=4
const center=()=>({x:800,y:480})
function approach(point:Position,to:Position,speed:number,gap=0){
  const dx=to.x-point.x,dy=to.y-point.y,d=Math.hypot(dx,dy)
  if(d<=gap)return false
  const scale=Math.min(speed,d-gap)/d
  point.x+=dx*scale
  point.y+=dy*scale
  return true
}
export function run(canvas:HTMLCanvasElement,current:()=>{live:Live,hide:boolean}){
  const g=canvas.getContext('2d',{alpha:false,desynchronized:true})!
  g.imageSmoothingEnabled=false
  g.textAlign='center'
  g.font='bold 15px Arial'
  const {hero,mapState}=current().live
  const zone=current().live.game.state.zone
  const saved=mapState.current.get(hero.user)
  const origin=saved?.zone===zone?saved:{...center(),eventAt:0}
  const map=terrain(zone)
  const team=Array.from({length:b.teamLimit},(_,i)=>({x:origin.x+(origin.x<360?1:-1)*60*i,y:origin.y}))
  const directions:Facing[]=team.map(()=>rows.south)
  const player=team[0],camera={x:clamp(player.x-400,800),y:clamp(player.y-224,512)}
  const keys=new Set<string>()
  const exits=routes[zone]
    .map((id,i,all)=>({id,x:i%2?64:1536,y:480+((i>>1)-(Math.ceil(all.length/2)-1)/2)*135}))
  let goal:Position|undefined,audio:AudioContext|undefined
  function unlock(){
    if(window.AudioContext){audio??=new AudioContext();void audio.resume()}
  }
  function alertRare(){
    if(!audio)return
    const tone=audio.createOscillator(),volume=audio.createGain(),t=audio.currentTime
    tone.frequency.setValueAtTime(720,t)
    tone.frequency.exponentialRampToValueAtTime(1710,t+.28)
    volume.gain.setValueAtTime(.12,t)
    volume.gain.exponentialRampToValueAtTime(.001,t+.46)
    tone.connect(volume).connect(audio.destination)
    tone.start();tone.stop(t+.5)
  }
  function key(e:KeyboardEvent){
    if(e.target instanceof HTMLElement&&e.target.closest('input,select,textarea,dialog'))return
    if(!/^(Key[WASD]|Arrow(Left|Right|Up|Down))$/.test(e.code))return
    e.preventDefault()
    keys.add(e.code)
    goal=undefined
  }
  const release=(e:KeyboardEvent)=>keys.delete(e.code)
  const blur=()=>keys.clear()
  function click(e:PointerEvent){
    const {game}=current().live
    if(game.state.auto)return
    const r=canvas.getBoundingClientRect()
    goal={x:camera.x+(e.clientX-r.left)*800/r.width,y:camera.y+(e.clientY-r.top)*448/r.height}
  }
  window.addEventListener('keydown',key)
  window.addEventListener('keyup',release)
  window.addEventListener('blur',blur)
  window.addEventListener('pointerdown',unlock)
  canvas.addEventListener('pointerdown',click)
  function label(t:string,x:number,y:number,color='#fff6db'){
    g.lineWidth=4
    g.strokeStyle='#0f1120'
    g.strokeText(t,x,y)
    g.fillStyle=color
    g.fillText(t,x,y)
  }
  function ring(x:number,y:number,r:number,color:string,end=1){
    g.beginPath()
    g.strokeStyle=color
    g.lineWidth=4
    g.arc(x,y,r,-Math.PI/2,Math.PI*(end*2-.5))
    g.stroke()
  }
  function bar(x:number,y:number,fraction:number,color:string){
    g.fillStyle='#151520'
    g.fillRect(x-32,y,64,7)
    g.fillStyle=color
    g.fillRect(x-31,y+1,62*clamp(fraction,1),5)
  }
  let last=0,sent=-Infinity,at=0,start=0,beam=-Infinity,portal=false,rest=false
  let enemy={...player},fresh=true,previousAuto=false
  const fps=new URLSearchParams(location.search).has('fps')
  let sampleStart=0,frames=0,rate=0
  function paint(now:number,timed:boolean){
    const dt=Math.min(.05,(now-last)/1000)
    last=now
    const {live,hide}=current(),{game}=live,a=game.state,s=a
    const members=game.heroes.filter(h=>h.position!==null&&h.hp>0)
    const h=members[0]??game.heroes[0],party=members.slice(1)
    const auto=a.auto
    const mount=s.legacy.equipped
    const mounted=mount>=0&&!auto&&!s.rest
    const e=auto?a.event:null
    if(auto!==previousAuto){goal=undefined;previousAuto=auto}
    if(!e)fresh=true
    if(e&&at!==e.at){
      at=e.at
      start=e.at===origin.eventAt?now-1000:now
      if(fresh){
        const direction=player.x<250?1:player.x>1350?-1:Math.cos(at)>0?1:-1
        enemy={x:player.x+direction*165,y:clamp(player.y+95*Math.sin(at)-140,780)+140}
        if(start===now&&rare(e.target)){alertRare();beam=now}
      }
      fresh=!e.hp||!!s.rest
      if(start===now&&e.caught&&rare(e.target)){alertRare();beam=now}
    }
    const age=now-start
    const axis=(a:string,b:string)=>Number(keys.has('Key'+a)||keys.has('Arrow'+b))
    const dx=axis('D','Right')-axis('A','Left'),dy=axis('S','Down')-axis('W','Up')
    if(s.rest&&!rest){goal=undefined}
    rest=!!s.rest
    const oldX=player.x,oldY=player.y
    if(rest)approach(player,center(),dt*500)
    const dest=auto?(e?enemy:undefined):dx||dy?{x:player.x+dx*100,y:player.y+dy*100}:goal
    if(!rest&&dest)approach(player,dest,dt*(auto?270:mounted?220*b.legacy.mountSpeed:220),auto?114:0)
    player.x=Math.max(22,clamp(player.x,mapSize.x-22))
    player.y=Math.max(100,clamp(player.y,mapSize.y-18))
    const moving=oldX!==player.x||oldY!==player.y
    directions[0]=facing(player.x-oldX,player.y-oldY,directions[0])
    camera.x+=(clamp(player.x-400,800)-camera.x)*(1-Math.exp(-8*dt))
    camera.y+=(clamp(player.y-224,512)-camera.y)*(1-Math.exp(-8*dt))
    if(now-sent>450){live.position(player.x,player.y);sent=now}
    g.save()
    g.translate(-Math.round(camera.x),-Math.round(camera.y))
    g.drawImage(map,0,0)
    let near=false
    for(const p of exits){
      const open=s.level>=c.zones[p.id].min
      ring(p.x,p.y,30+Math.sin(now/200)*4,open?'#8cffff':'#ee9086')
      ring(p.x,p.y,22,'#cd91f8')
      if(p.x>=camera.x&&p.x<=camera.x+800){
        const caption=(open?'':'🔒 Nv. '+c.zones[p.id].min+' · ')+c.zones[p.id].name
        const pad=g.measureText(caption).width/2+8
        label(caption,Math.max(camera.x+pad,Math.min(camera.x+800-pad,p.x)),p.y-44)
      }
      if(!auto&&!rest&&Math.hypot(player.x-p.x,player.y-p.y)<36){
        near=true
        if(!portal&&open&&!live.busy)live.send('map',{zone:p.id})
      }
    }
    portal=near
    if(!hide)for(const v of live.players)if(v.zone===zone){
      const ride=(v.mount??-1)>=0
      if(ride)drawMount(g,v.mount!,v.x,v.y,0,false,v.style,v.trail)
      draw(g,v.id,v.shiny,v.x,v.y-(ride?30:0),ride?44:56)
      const title=ride&&v.style?.renown?c.mountTitles[mountTitleIndex(v.style.renown)]+' '+v.style.renown:c.prestigeTitles[titleIndex(v.prestige??0)]
      label((v.vip?'♛ VIP · ':'')+(title?title+' · ':'')+v.name,v.x,v.y-(ride?84:62),v.vip?'#ffd577':'#bce3ff')
    }
    const step=Math.floor(now/145)
    const attacking=e&&!rest&&age>=0&&age<220
    const castFrame=Math.floor(age/55)
    function member(i:number,id:number,shiny:boolean,walking:boolean,size:number){
      const p=team[i]
      draw(g,id,shiny,p.x,p.y,size,attacking?castFrame:walking?step:0,attacking?rows.attack:directions[i],!!attacking&&enemy.x<p.x)
    }
    for(let i=0;i<party.length;i++){
      const m=party[i],p=team[i+1]
      const px=p.x,py=p.y
      approach(p,team[i],dt*340,65)
      // Keep a clear path for the leader when doubling back through the line.
      for(let j=0;j<=i;j++){
        const other=team[j],dx=p.x-other.x,dy=p.y-other.y
        const d=Math.hypot(dx,dy),gap=j===0?74:56
        if(d<gap){
          p.x=other.x+(d?dx/d:-1)*gap
          p.y=other.y+(d?dy/d:0)*gap
        }
      }
      p.x=Math.max(30,clamp(p.x,mapSize.x-30))
      p.y=Math.max(65,clamp(p.y,mapSize.y-10))
      if(m.hp){
        directions[i+1]=facing(p.x-px,p.y-py,directions[i+1])
        member(i+1,m.data.species,m.data.shiny,p.x!==px||p.y!==py,50)
        bar(p.x,p.y-52,m.hp/m.stats[0],'#77deec')
      }
    }
    const {x,y}=player,skin=h.data
    ring(x,y,19,'#ffe6a3')
    const style=s.legacy.workshop.styles[mount]
    if(mounted){
      drawMount(g,mount,x,y,moving?step:0,directions[0]===rows.west,style,s.legacy.workshop.trail)
      draw(g,skin.species,skin.shiny,x,y-30,48,0,directions[0])
    }else member(0,skin.species,skin.shiny,moving,64)
    const title=mounted&&style?.renown?c.mountTitles[mountTitleIndex(style.renown)]+' '+style.renown:c.prestigeTitles[titleIndex(s.legacy.prestige)]
    label((title?title+' · ':'')+h.data.name,x,y-(mounted?94:78))
    bar(x,y-(mounted?88:72),h.hp/h.stats[0],'#66f4ac')
    if(a.cooldown)ring(x,y-30,38,'#59ffab',a.cooldown/3)
    if(e&&!rest&&(e.hp||age<990)){
      const u=enemy.x,v=enemy.y
      if(now-beam<1500){
        const beamColor=g.createLinearGradient(u-30,v,u+30,v)
        beamColor.addColorStop(0,'#ffea7400');beamColor.addColorStop(.5,'#fff3a6cc');beamColor.addColorStop(1,'#ffea7400')
        g.fillStyle=beamColor;g.fillRect(u-30,v-500,60,500)
      }
      if(e.hp||age<220){
        draw(g,e.target.id,e.target.shiny,u,v,60,attacking?castFrame:0,attacking?rows.attack:facing(x-u,y-v,rows.south),!!attacking&&x<u)
        bar(u,v-67,e.hp/e.max,'#ff8377')
        label(c.heroes[e.target.id].name+(e.target.p?' · P'+e.target.p:'')+(e.target.shiny?' ✦':''),u,v-74)
      }
      if(age<220){
        const t=age/220
        for(const p of team.filter((_,i)=>!i||party[i-1]?.hp))ring(p.x+(u-p.x)*t,p.y-30+(v-p.y)*t,4,'#fff2ac')
        if(e.incoming)ring(u+(x-u)*t,v-30+(y-v)*t,5,'#ff8773')
      }
      if(age<850){
        label('−'+fmt(e.damage),u,v-92-age/22,'#ffdf86')
        if(e.incoming)label('−'+fmt(e.incoming),x,y-90-age/25,'#ff9991')
        if(e.heal){ring(x,y-28,20+age/24,'#56ff9a');label('+'+fmt(e.heal),x+42,y-64-age/20,'#68ffae')}
      }
      if(!e.hp&&e.orb!==undefined&&age>=220){
        ring(u,v-28,16,'#8effff')
        const t=clamp((age-220)/260,1),shake=Math.sin(clamp((age-480)/330,1)*6*Math.PI)*6
        ring(x+(u-x)*t+shake,y-28+(v-y)*t-220*t*(1-t),10,['#fff','#6bcaff','#c288ff','#ffc657'][e.orb])
        if(age>810)label(e.released?'Liberado':e.caught?'Capturado!':'Escapou',u,v-62)
      }
    }
    g.restore()
    if(fps){
      if(!sampleStart)sampleStart=now
      else frames++
      if(now-sampleStart>=1000){
        rate=frames*1000/(now-sampleStart)
        frames=0
        sampleStart=now
      }
      label(rate.toFixed(1)+(timed?' FPS · timer':' FPS · rAF'),721,24)
    }
    if(rest){
      g.fillStyle='rgba(9,12,25,'+Math.min(.8,.3+s.rest*.04)+')'
      g.fillRect(0,0,800,448)
      label('Recuo ao acampamento · '+s.rest+' s',400,211)
      label(!a.potions[a.potion]?'Sem poções em estoque':a.threshold?'Verifique o tier e o gatilho de cura':'Auto-Pot desligado',400,242,'#ffd298')
    }
  }
  const stop=mapClock(paint)
  return ()=>{
    mapState.current.set(hero.user,{...player,zone,eventAt:at})
    stop()
    window.removeEventListener('keydown',key)
    window.removeEventListener('keyup',release)
    window.removeEventListener('blur',blur)
    window.removeEventListener('pointerdown',unlock)
    canvas.removeEventListener('pointerdown',click)
    void audio?.close()
  }
}
