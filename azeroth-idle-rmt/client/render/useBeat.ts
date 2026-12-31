import {useEffect,useState} from 'react'
import type {Live} from '../session'
import {active,hitAt,healAt,strikeAt,revealAt,endAt} from './timing'

// Redraw the DOM only at transitions. Canvas reads the same monotonic clock.
export function useBeat({game,feed}:Live){
  const [,refresh]=useState(0)
  const sample=feed?.latest,start=feed?.receivedAt
  useEffect(()=>{
    if(!sample)return
    const timers=[hitAt,healAt,strikeAt,revealAt,endAt,5001]
      .map(t=>start+t-performance.now()).filter(t=>t>0)
      .map(t=>window.setTimeout(()=>refresh(n=>n+1),Math.ceil(t)+1))
    return ()=>timers.forEach(t=>clearTimeout(t))
  },[start,sample])
  const dt=sample?performance.now()-start:Infinity
  return {dt,beat:active(sample,game.state.zone,dt)}
}
