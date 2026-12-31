import {actionFrame} from './atlas'
import {drawingTime,rhythm} from './rhythm'
import {flourish} from './emblems'
import {pose} from './motion'
import {raid,breakPoint,bossEntrance,fracture} from './raid'
import {bladeSeparation,launchPoint,weaponPoint,windup,glint} from './presence'
import {signature,followThrough,hasSwing,spellColor} from './signatures'
import {active,allyLife,enemyLife,strikeAt,hitAt,healAt} from './timing'
import {useEffect,useRef} from 'react'
import type {Live} from '../session'
import {mount,shake,type Surface,type Mode} from './core'
import {landscape} from './scene'
import {large,formation,duration,unit,cast} from './units'
import {Bursts,effect} from './effects'

function bar(s:Surface,x:number,y:number,width:number,fraction:number,k:string){
  const {ctx}=s
  x-=width>>1
  ctx.fillStyle='#110e1d'
  ctx.fillRect(x-1,y-1,width+2,5)
  ctx.fillStyle=k
  ctx.fillRect(x,y,Math.round(width*fraction),3)
  ctx.fillStyle='#060e2580'
  for(let j=8;j<width;j+=8)ctx.fillRect(x+j,y,1,3)
}
export function Arena({live,mode}:{live:Live,mode:Mode}){
  const node=useRef<HTMLCanvasElement>(null)
  const view={...live,team:live.game.heroes.slice(0,6).filter(a=>a.position!==null)}
  const current=useRef(view)
  current.current=view
  useEffect(()=>{
    let pool=new Bursts()
    let entered=-Infinity,previousBoss=-1
    let seen=0,previousWidth=0,zone=-1
    return mount(node.current!,mode,s=>{
      const {game,feed,team}=current.current
      const {state}=game
      const {time,w,h,ctx}=s
      if(previousWidth!==w||zone!==state.zone){pool=new Bursts();previousBoss=-1;previousWidth=w;zone=state.zone}
      const sample=feed.latest
      const dt=Math.max(0,time-feed.receivedAt)
      const beat=active(sample,state.zone,dt)
      const enemy=beat?.enemy??state.enemy
      const ex=Math.round(w*.76),ey=h-60
      const target=team.findIndex(a=>a.id===beat?.target)
      const front=formation(w,h,Math.max(0,target),team.length)
      const moving=s.mode!=='Reduzido'
      const killed=beat&&sample?.kills
      const impact=dt-strikeAt
      if(beat&&seen!==beat.at){
        seen=beat.at
        const start=feed.receivedAt
        const magic=team.some(a=>a.hp&&cast(a.data.species))
        const physical=team.some(a=>a.hp&&!cast(a.data.species))
        if(dt<520){
          pool.add(start+hitAt,front.x+25,front.y-48,'-'+beat.received,'#ff7777')
          if(beat.healed)pool.add(start+healAt,front.x+26,front.y-23,'+'+beat.healed,'#86ff94')
          if(beat.dealt)pool.add(start+strikeAt,ex,ey-(large(beat.enemy.species)?110:65),String(beat.dealt),
            beat.critical?'#ffdb48':magic&&physical?'#dbbaff':magic?'#91ecff':'#fff2cb',beat.critical)
        }
      }
      const boss=enemy&&large(enemy.species)
      if(boss&&previousBoss!==enemy.species)entered=time
      previousBoss=boss?enemy.species:-1
      const broken=!!(boss&&beat&&breakPoint(enemy.hp,enemy.hp-beat.dealt,enemy.max))
      const incoming=boss&&beat?.received?Math.sign(shake(dt-hitAt)):0
      const nudge=moving?incoming+(killed||broken?shake(impact):0):0
      ctx.translate(nudge,0)
      landscape(s,state.zone)
      if(nudge){
        ctx.fillStyle='#101426'
        ctx.fillRect(nudge>0?-nudge:w,0,2,h)
      }
      if(enemy&&boss)bossEntrance(s,enemy.species,enemy.shiny,ex,ey,time-entered)
      if(enemy&&boss&&beat)raid(s,enemy.species,enemy.shiny,ex,ey,front.x,front.y,dt,broken,!!killed)
      if(enemy&&(!killed||dt<935)){
        const death=killed&&impact>=0
        const strike=beat&&dt<hitAt*1.65
        const hit=beat&&impact>=0&&impact<150
        const step=moving&&beat&&dt<hitAt*1.65?pose(enemy.species,dt/hitAt,true,s.mode,hitAt):{x:0,y:0}
        const recoil=moving&&hit&&!death?Math.round(Math.sin(impact/150*Math.PI)*(broken?9:4)):0
        unit(s,enemy.species,enemy.shiny,ex+step.x+recoil,ey,true,death?4:strike?cast(enemy.species)?2:1:hit?3:0,
          death?impact/435:strike?dt/hitAt:impact/150,!!hit&&impact<90,step.y,false,hitAt)
        if(!death&&!strike&&!hit)glint(s,enemy.species,true,enemy.shiny,ex,ey)
        if(broken)fracture(s,enemy.species,enemy.shiny,ex,ey,impact,!!killed)
        const life=enemyLife(enemy.hp,beat,dt)
        if(life>0){
          bar(s,ex,ey+6,boss?80:56,life/enemy.max,'#ff6956')
          if(boss){
            ctx.fillStyle='#ffdc89'
            for(const dx of [-20,0,20])ctx.fillRect(ex+dx,ey+4,1,7)
          }
        }
        if(strike&&!death&&hasSwing(enemy.species,cast(enemy.species))){
          const scale=boss?2:1
          followThrough(s,enemy.species,enemy.shiny,ex+step.x+recoil,ey+step.y-23*scale,drawingTime(enemy.species,dt/hitAt),-1,scale,actionFrame(enemy.species,s.time,1,dt/hitAt,s.mode,hitAt))
        }
        if(strike&&!death){
          const origin=weaponPoint(enemy.species,true,actionFrame(enemy.species,s.time,1,dt/hitAt,s.mode,hitAt),true)
          const release=drawingTime(enemy.species,dt/hitAt)
          windup(s,enemy.species,enemy.shiny,ex+origin.x+step.x,ey+origin.y+step.y,release*3)
          if(release>=.25&&release<1){
            const launch=launchPoint(enemy.species,true,s.mode,hitAt,.25)
            signature(s,enemy.species,enemy.shiny,ex+launch.x,ey+launch.y,front.x,front.y-25,(release-.25)/.75,bladeSeparation(enemy.species,true,s.mode,hitAt,.25))
          }
        }
        if(beat?.received){
          effect(s,0,front.x,front.y-25,(dt-hitAt)/145)
          flourish(s,enemy.species,spellColor(enemy.species,enemy.shiny),front.x+12,front.y-24,-1,(dt-hitAt)/208)
        }
        if(beat&&sample?.attempts){
          const t=(dt-620)/355
          effect(s,3,ex,ey-29,t)
          const icons=s.bank.get('/pixel/icons.png')
          if(icons&&t>0&&moving){
            const x=Math.round(front.x+(ex-front.x)*Math.min(1,t*1.4))
            const y=Math.round(ey-40-Math.sin(t*Math.PI)*38)
            ctx.drawImage(icons,144,0,16,16,x-8,y,16,16)
          }
        }
        if(beat&&sample?.drops)effect(s,2,ex,ey-29,(dt-760)/225)
      }
      const physical=team.findIndex(v=>v.hp&&!cast(v.data.species))
      const caster=team.findIndex(v=>v.hp&&cast(v.data.species))
      // The back row is painted first. Allies always use their small rig.
      for(const idx of [4,1,3,0,5,2]){
        const a=team[idx]
        if(!a)continue
        const {x,y}=formation(w,h,idx,team.length)
        const hurt=beat&&idx===target
        if(!a.hp&&(!hurt||dt>680))continue
        const id=a.data.species,spell=cast(id),span=duration(a)
        // Stagger preparation, retaining the same authoritative impact time.
        const windupMs=Math.max(225,span-idx*18)
        const t=(impact+windupMs)/windupMs
        const draw=drawingTime(id,t)
        const attacking=a.hp&&beat&&beat.dealt&&t>=0&&t<1
        const hit=hurt&&dt>=hitAt&&dt<hitAt+95
        const step=moving&&beat?.dealt&&a.hp&&t>0&&t<1.65?pose(id,t,false,s.mode,windupMs):{x:0,y:0}
        const recoil=moving&&hit?Math.round(Math.sin((dt-hitAt)*Math.PI/95)*(rhythm(id)?.[4]??4)*(boss?1.4:1)):0
        const recovering=beat?.dealt&&t>=1&&t<1.65
        const salute=boss&&killed&&dt>=740&&a.hp
        const row=!a.hp&&dt>=hitAt?4:salute?5:attacking||recovering?spell?2:1:hit?3:0
        unit(s,id,a.data.shiny,x+step.x-recoil,y,false,row,!a.hp?(dt-hitAt)/(680-hitAt):row===5?(dt-740)/255:row===3?(dt-hitAt)/95:t,!!hit,row===5?0:step.y,false,windupMs)
        if(row===0&&a.hp)glint(s,id,false,a.data.shiny,x,y)
        bar(s,x,y+4,32,allyLife(a.hp,hurt?beat:null,dt)/a.stats[0],'#6add87')
        if(hurt&&beat.healed)effect(s,2,x,y-20,(dt-healAt)/420)
        if((state.templeUntil>Date.now()||game.events.xp>1||game.events.drops>1)&&s.mode==='Completo')effect(s,3,x,y-24,((time+idx*280)%3600)/650)
        if(spell&&attacking)bar(s,x,y+9,32,t,'#78ddff')
        const show=s.mode==='Completo'||idx===(spell?caster:physical)
        if(!salute&&show&&hasSwing(id,spell)&&!hit&&(attacking||recovering))followThrough(s,id,a.data.shiny,x+step.x,y+step.y-23,draw,1,1,actionFrame(id,s.time,row,t,s.mode,windupMs))
        if(show&&!hit&&a.hp&&beat?.dealt&&draw>=.44&&draw<1.12){
          const origin=weaponPoint(id,false,actionFrame(id,s.time,row,t,s.mode,windupMs),true)
          flourish(s,id,spellColor(id,a.data.shiny),x+origin.x+step.x,y+origin.y+step.y,1,(draw-.44)/.68)
        }
        if(attacking&&show&&!hit){
          const origin=weaponPoint(id,false,actionFrame(id,s.time,row,t,s.mode,windupMs),true)
          windup(s,id,a.data.shiny,x+origin.x+step.x,y+origin.y+step.y,draw/.44)
          if(draw>=.44){
            const launch=launchPoint(id,false,s.mode,windupMs,.44)
            signature(s,id,a.data.shiny,x+launch.x,y+launch.y,ex-6,ey-(large(enemy?.species??-1)?44:28),(draw-.44)/.56,bladeSeparation(id,false,s.mode,windupMs,.44))
          }
        }
      }
      if(beat?.dealt&&moving)effect(s,0,ex,ey-(boss?44:28),impact/205)
      if(moving&&beat?.critical&&beat.dealt&&impact>=0&&impact<220){
        const t=impact/220,radius=10+Math.round(30*Math.sqrt(t))
        ctx.save()
        ctx.globalAlpha=1-t
        for(const d of [-1,1])for(const v of [-1,1]){
          ctx.fillStyle='#ffc448'
          for(let j=0;j<9;j++)ctx.fillRect(ex+d*(radius+j),ey-(boss?44:28)+v*(radius+j),j<4?3:1,2)
          ctx.fillStyle='#fff6d6'
          ctx.fillRect(ex+d*radius,ey-(boss?44:28)+v*radius,3,3)
        }
        ctx.restore()
      }
      landscape(s,state.zone,true)
      pool.draw(s)
    })
  },[mode])
  return <div className="stage"><canvas ref={node} width="480" height="270" aria-label="Combate da equipe contra o inimigo da zona"/></div>
}
