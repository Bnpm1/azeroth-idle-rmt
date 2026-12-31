export type Mode='Completo'|'Compacto'|'Econômico'|'Reduzido'
export function viewport(width:number,dpr:number,height=Infinity,battle=false){
  // Prefer a larger integer projection only when the full terrain cannot reach 2×.
  const fitsDouble=width>=960&&height>=540
  const closeUp=battle&&(height<270||(dpr===1&&!fitsDouble&&width>=640&&height>=360))
  const w=width<480||closeUp?320:480,h=w*9/16
  const scale=Math.max(1,Math.floor(Math.min(width/w,height/h)*dpr))
  return {w,h,css:w*scale/dpr}
}
export function cover(width:number,height:number,dpr:number){
  const w=480,h=270
  const scale=Math.max(1,Math.ceil(Math.max(width/w,height/h)*dpr))
  return {w,h,css:w*scale/dpr}
}
export function shake(ms:number){
  return ms<0||ms>=135?0:[2,-2,1,-1,1,0][Math.floor(ms/24)]
}
// Seven actors with three sheets each plus terrain, effects and UI.
const imageLimit=32
export class Bank{
  private terrain=""
  private images=new Map<string,HTMLImageElement>()
  get(src:string){
    let image=this.images.get(src)
    if(image){
      // Preserve frequently drawn terrain and active actors on a busy map.
      if(this.images.size>=imageLimit){
        this.images.delete(src)
        this.images.set(src,image)
      }
    }else{
      // Each zone decodes to ~2.64 MiB. Retain only the current landscape.
      if(src.startsWith('/pixel/zone-')){
        this.images.delete(this.terrain)
        this.terrain=src
      }
      image=new Image()
      image.src=src
      if(this.images.size>=imageLimit)this.images.delete(this.images.keys().next().value!)
      this.images.set(src,image)
    }
    return image.complete&&image.naturalWidth?image:null
  }
  clear(){this.images.clear()}
}
export type Surface={ctx:CanvasRenderingContext2D,w:number,h:number,time:number,mode:Mode,bank:Bank}
// Pick the largest integer projection available on the physical display.
// A landscape phone can fit a 2x close view where the wide grid fits only 1x.
export function focusViewport(width:number,height:number,dpr:number){
  const wide=viewport(width,dpr,height,true)
  const scale=Math.max(1,Math.floor(Math.min(width/320,height/180)*dpr))
  const css=320*scale/dpr
  return wide.css>css&&wide.css*9/16<=height?wide:{w:320,h:180,css}
}
export function nextPaint(time:number,due:number,fps:number){
  if(time+.5<due)return due
  const period=1000/fps
  return (time-due>=period?time:due)+period
}

export function mount(canvas:HTMLCanvasElement,mode:Mode,paint:(s:Surface)=>void,fill=false){
  const ctx=canvas.getContext('2d',{alpha:false})!
  const holder=canvas.parentElement!
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  const bank=new Bank()
  let frame=0,due=-Infinity,dpr=0,visible=true,disposed=false
  function fit(){
    dpr=window.devicePixelRatio||1
    const battle=holder.closest('.hunt')
    const short=window.innerWidth<=900&&window.innerHeight<=500&&window.innerWidth>window.innerHeight
    const height=battle?Math.max(180,window.innerHeight-(short?116:395)):Infinity
    const width=holder.clientWidth
    const focused=holder.closest('.theater')
    const room=Math.max(180,window.innerHeight-(window.innerHeight<500?114:240))
    const {w,h,css}=focused?focusViewport(width,room,dpr):battle?focusViewport(width,height,dpr):fill?cover(width,holder.clientHeight,dpr):viewport(width,dpr,height,!!battle)
    canvas.width=w
    canvas.height=h
    canvas.style.width=css+'px'
    ctx.imageSmoothingEnabled=false
    due=-Infinity
  }
  function loop(time:number){
    if(disposed||document.hidden||!visible)return
    frame=requestAnimationFrame(loop)
    if(dpr!==window.devicePixelRatio)fit()
    const detail=reduced.matches?'Reduzido':mode
    const fps=detail==='Reduzido'?8:detail==='Econômico'?15:detail==='Completo'?60:30
    const next=nextPaint(time,due,fps)
    if(next===due)return
    due=next
    ctx.save()
    paint({ctx,w:canvas.width,h:canvas.height,time,mode:detail,bank})
    ctx.restore()
  }
  function wake(){
    cancelAnimationFrame(frame)
    // A modal freezes only the obscured canvas. Its guide stays interactive.
    const covered=document.querySelector('dialog[open]')&&!canvas.closest('dialog[data-front]')
    if(visible&&!covered&&!document.hidden&&!disposed)frame=requestAnimationFrame(loop)
  }
  const resize=new ResizeObserver(fit)
  const watch=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;wake()})
  window.addEventListener('resize',fit)
  resize.observe(holder)
  watch.observe(canvas)
  document.addEventListener('visibilitychange',wake)
  document.addEventListener('realm-modal',wake)
  fit()
  wake()
  return ()=>{
    disposed=true
    cancelAnimationFrame(frame)
    window.removeEventListener('resize',fit)
    resize.disconnect()
    watch.disconnect()
    document.removeEventListener('visibilitychange',wake)
    document.removeEventListener('realm-modal',wake)
    bank.clear()
  }
}
