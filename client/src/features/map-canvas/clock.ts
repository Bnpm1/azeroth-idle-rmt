// Keep one animation request pending. A visible remote display may deliver
// only one compositor callback per second even when the main thread is idle.
export function mapClock(paint:(now:number,timed:boolean)=>void){
  const period=1000/60
  let frame=0,timer=0,next=0,previous=0,regular=0,timed=false
  function tick(now:number){
    if(now<next-1)return
    next=now-next>period*2?now+period:next+period
    paint(now,timed)
  }
  function backup(){
    if(document.hidden)return
    timed=true
    tick(performance.now())
    timer=window.setTimeout(backup,Math.max(1,next-performance.now()))
  }
  function sync(){
    if(document.hidden)return
    frame=requestAnimationFrame(sync)
    const now=performance.now()
    regular=now-previous<28?regular+1:0
    previous=now
    if(timed&&regular<6)return
    timed=false
    clearTimeout(timer)
    timer=window.setTimeout(backup,80)
    tick(now)
  }
  function stop(){
    clearTimeout(timer)
    cancelAnimationFrame(frame)
  }
  function resume(){
    stop()
    timed=false
    next=previous=regular=0
    if(!document.hidden)frame=requestAnimationFrame(sync)
    if(!document.hidden)timer=window.setTimeout(backup,80)
  }
  document.addEventListener('visibilitychange',resume)
  resume()
  return ()=>{stop();document.removeEventListener('visibilitychange',resume)}
}
