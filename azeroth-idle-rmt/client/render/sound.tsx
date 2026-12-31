import {useEffect,useRef,useState} from 'react'
import {create} from 'zustand'
import {Modal} from '../ui'
import type {Sample} from './feed'
import {distinction} from '../../shared/discoveries'
import {large} from './units'
import {breakPoint} from './raid'
import {hitAt,healAt,revealAt,strikeAt} from './timing'

const levels={Combate:38,Ambiente:16,Interface:25}
type Channel=keyof typeof levels
const channels=Object.keys(levels) as Channel[]
function preferences(){
  if(typeof window==='undefined')return levels
  const values={...levels}
  for(const key of channels){
    const v=localStorage.getItem('som.'+key)
    if(v!==null&&Number.isFinite(+v))values[key]=Math.min(100,Math.max(0,+v))
  }
  return values
}
const useMixer=create(()=>({open:false,enabled:false,volume:preferences()}))
export function Sound(){
  const enabled=useMixer(s=>s.enabled)
  return <button className="audio" aria-label="Ajustar som" aria-haspopup="dialog" onClick={()=>useMixer.setState({open:true})}>{enabled?'Com som':'Sem som'}</button>
}

function pulse(ctx:AudioContext,volume:number,from:number,to:number,duration:number){
  if(!volume||document.hidden||ctx.state!=='running')return
  const osc=ctx.createOscillator(),gain=ctx.createGain(),now=ctx.currentTime
  osc.frequency.setValueAtTime(from,now)
  osc.frequency.exponentialRampToValueAtTime(to,now+duration*.7)
  gain.gain.setValueAtTime(.0001,now)
  gain.gain.linearRampToValueAtTime(volume*.001,now+.006)
  gain.gain.exponentialRampToValueAtTime(.0001,now+duration)
  osc.connect(gain).connect(ctx.destination)
  osc.start();osc.stop(now+duration)
}

export function Mixer({sample,start,zone,battle}:{sample?:Sample,start:number,zone:number,battle:boolean}){
  const sound=useRef<AudioContext>()
  const {open,enabled,volume}=useMixer()
  useEffect(()=>()=>{void sound.current?.close();useMixer.setState({open:false,enabled:false})},[])
  useEffect(()=>{
    const ctx=sound.current
    if(!ctx||!enabled)return
    const click=(e:MouseEvent)=>{
      if(e.target instanceof Element&&e.target.closest('button'))pulse(ctx,volume.Interface,380,190,.055)
    }
    document.addEventListener('click',click)
    return ()=>document.removeEventListener('click',click)
  },[enabled,volume.Interface])
  useEffect(()=>{
    const ctx=sound.current
    if(!ctx||!enabled||!battle||!volume.Ambiente)return
    // Filtered noise for wind, with a lower cutoff in volcanic regions.
    const buffer=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate)
    const data=buffer.getChannelData(0)
    for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1
    const wind=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),gain=ctx.createGain()
    wind.buffer=buffer;wind.loop=true
    filter.type='lowpass'
    filter.frequency.value=[7,9,19].includes(zone)?175:[13,14,15].includes(zone)?960:520
    const change=()=>gain.gain.setTargetAtTime(document.hidden?0:volume.Ambiente*.001,ctx.currentTime,.12)
    gain.gain.value=0;change()
    wind.connect(filter).connect(gain).connect(ctx.destination)
    wind.start()
    document.addEventListener('visibilitychange',change)
    return ()=>{wind.stop();wind.disconnect();document.removeEventListener('visibilitychange',change)}
  },[zone,battle,enabled,volume.Ambiente])
  useEffect(()=>{
    const ctx=sound.current
    if(!ctx||!enabled||!battle||!sample)return
    const timers:number[]=[]
    function cue(at:number,from:number,to:number,duration:number){
      const delay=at+start-performance.now()
      if(delay>=0)timers.push(window.setTimeout(()=>pulse(ctx!,volume.Combate,from,to,duration),delay))
    }
    const {enemy,received,dealt}=sample.beat
    if(large(enemy.species)){
      if(sample.kills)cue(strikeAt+110,188,24,.38)
      if(received){
        const id=enemy.species
        if(id===80||id===81)cue(hitAt-72,1250,340,.13)
        if(id===90||id===86)cue(hitAt-150,54,205,.24)
        if(id===82||id===88)cue(hitAt+62,84,22,.31)
        cue(hitAt,116,36,.19)
      }
      if(breakPoint(enemy.hp,enemy.hp-dealt,enemy.max)){
        cue(strikeAt+25,92,28,.34)
        cue(strikeAt+65,510,130,.12)
      }
    }
    if(sample.beat.healed)cue(healAt,300,590,.12)
    if(sample.beat.dealt)cue(strikeAt,sample.beat.critical?265:150,45,sample.beat.critical?.22:.13)
    if(sample.drops)cue(revealAt,540,sample.highlights[0]?.shiny?1600:1150,.36)
    if(sample.drops&&sample.highlights[0]&&distinction(sample.highlights[0]))cue(revealAt+80,1750,730,.28)
    if(sample.wipes)cue(revealAt,180,38,.36)
    return ()=>timers.forEach(t=>clearTimeout(t))
  },[sample,start,battle,enabled,volume.Combate])
  if(!open)return null
  return <Modal title="Som do reino" close={()=>useMixer.setState({open:false})}>
    <div className="stack">
      <button aria-pressed={enabled} onClick={()=>{
        const ctx=sound.current??=new AudioContext()
        if(enabled)void ctx.suspend()
        else void ctx.resume()
        useMixer.setState({enabled:!enabled})
      }}>{enabled?'Silenciar':'Ativar som'}</button>
      {channels.map(key=><label key={key}>{key} · {volume[key]}%
        <input type="range" value={volume[key]} onChange={e=>{
          localStorage.setItem('som.'+key,e.target.value)
          useMixer.setState({volume:{...volume,[key]:Number(e.target.value)}})
        }}/>
      </label>)}
    </div>
  </Modal>
}
