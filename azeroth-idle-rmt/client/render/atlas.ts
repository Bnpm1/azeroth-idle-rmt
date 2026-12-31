import registration from './registration.json'
import {drawingTime,rhythm,contactHold,recoilFrame} from './rhythm'
import {cadence,gesture} from './motion'
import type {Surface,Mode} from './core'

export function atlasUrl(id:number,astral:boolean,classic=false){
  return '/gallery/'+id+(astral?'-astral':'')+(classic?'-motion.webp':'-cel.webp')
}
export const finaleUrl=(id:number,astral:boolean)=>'/finales/'+id+(astral?'-astral':'')+'.png'
export const passageUrl=(id:number,astral:boolean)=>'/passage/'+id+(astral?'-astral':'')+'.png'
// Exposure ends in fractions of time to contact. The ninth cel always lands
// on the server beat. Keep the heaviest poses on screen for longer.
const exposure:Record<ReturnType<typeof gesture>,number[]>={
  thrust:[.10,.22,.36,.53,.67,.79,.90,1,1.12,1.21,1.30],
  crush:[.09,.19,.32,.44,.57,.77,.90,1,1.16,1.25,1.32],
  cleave:[.10,.24,.38,.50,.66,.79,.91,1,1.15,1.24,1.32],
  pounce:[.08,.21,.39,.51,.64,.77,.89,1,1.09,1.21,1.31],
  volley:[.09,.19,.31,.43,.56,.72,.89,1,1.09,1.20,1.29],
  channel:[.11,.22,.33,.45,.56,.75,.88,1,1.13,1.22,1.31],
  hover:[.10,.20,.32,.46,.59,.74,.87,1,1.13,1.22,1.30],
  roll:[.10,.19,.31,.44,.56,.68,.82,1,1.09,1.18,1.28],
  dive:[.11,.23,.37,.50,.64,.76,.90,1,1.13,1.21,1.31]
}
// Register the sprite and its effects in the same 112 px coordinate system.
// The even offsets keep half-size allies on whole screen pixels.
const registered:Record<number,{x:number[],beats:number[]}>=registration
export const celOffset=(id:number,frame:number)=>registered[id]?.x[frame]??0

// Allocate the preparation budget once per character. Recovery and the
// authoritative moment of contact stay on the original clock.
const personal:Record<number,number[]>={}
for(const key of Object.keys(registered)){
  const id=Number(key)
  const ends=exposure[gesture(id)]
  const weights=registered[id].beats.map((weight,i)=>weight*(ends[i]-(ends[i-1]??0)))
  const total=weights.reduce((sum,w)=>sum+w,0)
  let elapsed=0
  personal[id]=weights.map((w,i)=>{
    elapsed+=w
    return i===7?1:elapsed/total
  })
}

// Sequences reuse only the actor's own drawings. Idle holds the extremities
// of the breath, then settles back through an intermediate pose.
const breaths={
  thrust:'0012232100',crush:'00011233210',cleave:'0012333210',pounce:'0123210110',
  volley:'0011223210',channel:'011223332110',hover:'0122332210',roll:'0012321010',dive:'0123322110'
}
export function actionFrame(id:number,time:number,row:number,phase:number,mode:Mode="Completo",span=660){
  if(row===5)return phase<.04?0:phase<.32?20:phase<.82?21:phase<.97?20:1
  if(row===4)return phase<.09?16:phase<.22?17:phase<.33?18:phase<.40?19:phase<.59?22:23
  // Reserve a whole display interval for each key at maximum haste.
  if((row===1||row===2)&&span<=500&&phase<1.65){
    const interval=1000/(mode==='Econômico'?15:mode==='Compacto'?30:60)/span
    if(phase>=1){
      const hold=contactHold(id,mode,span)
      // Share the remaining time between the two recoil drawings,
      // leaving at least one full display interval for the last stance.
      const settle=Math.min(.65,Math.max(.48,hold+3*interval))
      if(phase<1+hold)return 12
      if(phase>=1+settle-interval)return 15
      return recoilFrame(id,phase-1-hold,settle-interval-hold,interval)
    }
    if(phase<interval)return 4
    if(phase>=1-interval)return 11
  }
  if(row===3)return 16+Math.min(3,Math.floor(Math.max(0,phase)*4))
  if((row===1||row===2)&&phase<1.65){
    // Reserve contact even at the shortest allied windup (225 ms).
    // At 15 Hz read anticipation, charge, release, contact and recovery.
    if(mode==='Econômico'){
      if(phase<1)return phase<.32?4:phase<.65?7:11
      return phase<1+contactHold(id,mode,span)?12:15
    }
    const track=rhythm(id)
    if(track&&phase>=1){
      const hold=contactHold(id,mode,span)
      const elapsed=phase-1-hold
      const budget=(.46-hold)*.65
      if(elapsed<0)return 12
      if(elapsed>=budget)return 15
      return recoilFrame(id,elapsed,budget,1000/(mode==='Compacto'?30:60)/span)
    }
    phase=drawingTime(id,phase)
    const ends=personal[id]??exposure[gesture(id)]
    let index=0
    while(index<ends.length&&phase>=ends[index])index++
    return 4+index
  }
  const sequence=breaths[gesture(id)]
  return Number(sequence[Math.floor(time/cadence(id)+id)%sequence.length])
}
export function drawPose(s:Surface,atlas:HTMLImageElement,id:number,row:number,phase:number,scale:number,still?:number,span=660,finales?:HTMLImageElement|null,passage?:HTMLImageElement|null,classic=false){
  const index=still??(s.mode==='Reduzido'?0:actionFrame(id,s.time,row,phase,s.mode,span))
  // Both sheets can decode independently. Fall back to the original atlas.
  const column=index===11?0:index===12?1:index===20?2:index===22?3:-1
  let sheet=atlas, f=index
  if(passage&&column>=0){
    sheet=passage
    f=column
  }else if(finales&&(index===21||index===23)){
    sheet=finales
    f=index===21?0:1
  }else if(index>=20)f=index<22?6:19
  const {ctx}=s
  const fade=row===4&&still===undefined&&s.mode!=='Reduzido'&&phase>.82
  if(fade){
    ctx.save()
    ctx.globalAlpha*=Math.max(0,(1-phase)/.18)
  }
  ctx.drawImage(sheet,f%4*112,Math.floor(f/4)*112,112,112,((classic?0:celOffset(id,sheet===atlas?f:index))-56)*scale,-104*scale,112*scale,112*scale)
  if(fade)ctx.restore()
}
