import {drawingTime} from './rhythm'
import {omen} from './raid'
import {flourish} from './emblems'
import {actionFrame,atlasUrl,drawPose,finaleUrl,passageUrl} from './atlas'
import {pose,idleLift} from './motion'
import {signature,followThrough,hasSwing,spellColor} from './signatures'
import {bladeSeparation,launchPoint,weaponPoint,anchor,windup,pedestal} from './presence'
import {useEffect,useRef,useState} from 'react'
import {mount} from './core'
import {landscape} from './scene'
import catalog from '../../shared/data/azeroth-catalog.json'
import {large,unit,cast} from './units'

export function Encounter({zone,id,astral,classic=false,frame,sequence=0}:{sequence?:number,zone:number,id:number,astral:boolean,classic?:boolean,frame?:number}){
  const node=useRef<HTMLCanvasElement>(null)
  const duration=useRef(660)
  const started=useRef(-Infinity)
  const [speed,setSpeed]=useState(1)
  const selected=useRef({zone,id,astral,classic,frame,sequence})
  selected.current={zone,id,astral,classic,frame,sequence}
  useEffect(()=>{started.current=sequence?performance.now():-Infinity;duration.current=660;setSpeed(1)},[zone,id,astral,classic,frame,sequence])
  useEffect(()=>mount(node.current!,'Compacto',s=>{
    const current=selected.current
    const still=current.frame
    if(still!==undefined)s={...s,mode:'Reduzido'}
    landscape(s,current.zone)
    // Magnify smaller figures in the guide without changing their combat scale.
    const zoom=large(current.id)?1:s.w===480?3:2
    const hero=catalog.heroes[current.id]
    const scale=s.w===480?2:1
    const size=96*scale
    const portrait=hero.sprite?s.bank.get(atlasUrl(hero.id,current.astral,current.classic)):null
    const phase=(s.time-started.current)/duration.current
    const ending=current.sequence&&s.mode!=='Reduzido'&&phase>=0&&phase<1?current.sequence:0
    const attack=!current.sequence&&s.mode!=='Reduzido'&&phase>=0&&phase<1.65
    const step=attack?pose(hero.id,phase,true,s.mode,duration.current):{x:0,y:0}
    const row=attack?(cast(hero.id)?2:1):ending
    const base=s.h-36
    if(attack&&large(hero.id))omen(s,hero.id,current.astral,s.w/2,base,scale===2?56:50,base,phase)
    pedestal(s,s.w/2,base,Math.round(size*.49),current.astral?'#83fff7':catalog.rarityColors[hero.rarity])
    s.ctx.save()
    s.ctx.translate(s.w/2,base)
    s.ctx.translate(step.x,step.y)
    if(portrait){
      const bob=ending||attack||s.mode==='Reduzido'?0:idleLift(current.id,s.time)
      s.ctx.translate(0,bob)
      if(hero.id!==80||!current.classic)s.ctx.scale(-1,1)
      const finales=current.classic?null:s.bank.get(finaleUrl(hero.id,current.astral))
      const passage=current.classic?null:s.bank.get(passageUrl(hero.id,current.astral))
      drawPose(s,portrait,hero.id,row,phase,scale,still,duration.current,finales,passage,current.classic)
    }else{
      s.ctx.scale(zoom,zoom)
      unit(s,current.id,current.astral,0,0,true,row,phase,false,0,current.classic)
    }
    s.ctx.restore()
    if(attack){
      const draw=drawingTime(hero.id,phase)
      const origin=current.classic?anchor(hero.id,true):weaponPoint(hero.id,true,actionFrame(hero.id,s.time,row,phase,s.mode,duration.current),true)
      const factor=large(hero.id)?scale:scale*2
      const x=s.w/2+step.x+origin.x*factor,y=base+step.y+origin.y*factor
      if(hasSwing(hero.id,cast(hero.id),current.classic))followThrough(s,hero.id,current.astral,s.w/2+step.x,base+step.y-23*scale*2,draw,-1,scale*2,current.classic?undefined:actionFrame(hero.id,s.time,row,phase,s.mode,duration.current))
      const ink=spellColor(hero.id,current.astral)
      flourish(s,hero.id,ink,x,y,-1,(draw-.44)/.68,scale)
      // Keep the target clear of the navigation arrows and the zone banner.
      const tx=scale===2?56:50,ty=base-30
      flourish(s,hero.id,ink,tx,ty,-1,(phase-1)/.55,scale)
      s.ctx.save()
      s.ctx.scale(scale,scale)
      windup(s,hero.id,current.astral,x/scale,y/scale,draw/.44)
      if(draw>=.44&&draw<1){
        const launch=launchPoint(hero.id,true,s.mode,duration.current,.44,factor,current.classic)
        const pair=current.classic?undefined:bladeSeparation(hero.id,true,s.mode,duration.current,.44)
        const second=pair&&{x:pair.x*factor/scale,y:pair.y*factor/scale}
        signature(s,hero.id,current.astral,(s.w/2+launch.x)/scale,(base+launch.y)/scale,tx/scale,ty/scale,(draw-.44)/.56,second)
      }
      s.ctx.restore()
    }
    landscape(s,current.zone,true)
  }),[])
  return <div className="stage rehearsal"><canvas aria-label="Prévia da zona e do encontro" ref={node}/>
    {frame===undefined&&<div className="playback">
      <button type="button" className="replay" onClick={()=>{setSpeed(1);duration.current=660;started.current=performance.now()}}>{sequence===5?'Ver vitória':sequence===4?'Ver derrota':'Ver ataque'}</button>
      <button type="button" data-slow={speed===3} aria-label={'Ver '+(sequence===5?'vitória':sequence===4?'derrota':'ataque')+' em câmera lenta'} onClick={()=>{setSpeed(3);duration.current=1980;started.current=performance.now()}}>0,33×</button>
    </div>}
  </div>
}
