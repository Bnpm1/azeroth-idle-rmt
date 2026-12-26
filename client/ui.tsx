import {useEffect,useRef,type ReactNode} from 'react'
import {X} from 'lucide-react'
import {Glyph} from './Glyph'
import {c,b} from './session'

export function Portrait({id,icon=false}:{id:number,icon?:boolean}){
  return <span className={icon?'portrait ability':'portrait'} style={{backgroundPosition:icon?
    (id%3)*50+'% '+Math.floor(id/3)*50+'%':(id%4)*100/3+'% '+Math.floor(id/4)*100+'%'}}/>
}
export function Scene({id}:{id:number}){
  const n=c.zones[id].scene
  return <span className="scene" style={{backgroundPosition:(n%2)*100+'% '+Math.floor(n/2)*50+'%'}}/>
}
export function Role({name}:{name:string}){
  return <Glyph name={name==='tank'?'heavy-shield':name==='healer'?'health':'crossed-swords'}/>
}
export function Champion({id}:{id:number}){
  return <span aria-hidden="true" className="champion" style={{
    backgroundImage:'url(/champions'+Math.floor(id/2)+'.webp)',
    backgroundPosition:id%2?'right':'left'
  }}/>
}
export function Meter({value,max,color='gold'}:{value:number,max:number,color?:string}){
  return <div className={'meter '+color}><span style={{width:Math.min(100,100*value/max)+'%'}}/></div>
}
export function Modal({title,close,children}:{title:string,close:()=>void,children:ReactNode}){
  const ref=useRef<HTMLDialogElement>(null)
  useEffect(()=>{ref.current?.showModal()},[])
  return <dialog aria-label={title} ref={ref} onCancel={e=>{e.preventDefault();close()}}>
    <div className="line"><h2>{title}</h2><button className="icon" aria-label="Fechar" onClick={close}><X/></button></div>
    {children}
  </dialog>
}
export const passive=(race:number)=>c.races[race].passives.map(key=>{
  const names={xp:'XP',reputation:'reputação',armor:'armadura',mining:'mineração',dodge:'esquiva',healing:'cura',
    physical:'dano físico',leech:'roubo de vida',health:'vida máxima',spellCrit:'crítico mágico'}
  const k=key as keyof typeof names
  return '+'+Math.round(b.racial[k]*100)+'% '+names[k]
}).join(' · ')
export const effects:Record<string,string>={damage:'Dano extra',shield:'Escudo',combo:'Golpe duplo',heal:'Cura',execute:'Execução'}

export function Monster({name}:{name:string}){
  const i=c.monsters.indexOf(name)
  if(i<0) return null
  return <span className="portrait monster" style={{backgroundPosition:(i%5)*25+'% '+Math.floor(i/5)*25+'%'}}/>
}
export function ItemIcon({slot}:{slot:number}){
  const i=slot<0?12:slot
  return <span className="itemIcon" style={{backgroundPosition:(i%4)*100/3+'% '+Math.floor(i/4)*100/3+'%'}}/>
}
