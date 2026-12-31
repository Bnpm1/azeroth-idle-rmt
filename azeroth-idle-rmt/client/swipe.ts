import {useRef,type TouchEvent} from 'react'

// Keep vertical scrolling, pinch zoom and taps under browser control.
export function swipeStep(dx:number,dy:number){
  return Math.abs(dx)>=56&&Math.abs(dx)>2*Math.abs(dy)?(dx<0?1:-1):0
}
export function useSwipe(move:(step:number)=>void){
  const start=useRef<{x:number,y:number}>()
  return {
    onTouchStart(e:TouchEvent){
      const t=e.touches[0]
      start.current=e.touches.length===1?{x:t.clientX,y:t.clientY}:undefined
    },
    onTouchCancel(){start.current=undefined},
    onTouchEnd(e:TouchEvent){
      const point=start.current,t=e.changedTouches[0]
      start.current=undefined
      if(!point||!t||e.touches.length)return
      const step=swipeStep(t.clientX-point.x,t.clientY-point.y)
      if(step)move(step)
    }
  }
}
