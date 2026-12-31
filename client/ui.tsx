import {useEffect,useRef,type ReactNode} from 'react'
import {X} from 'lucide-react'
import {c} from './session'

export function Scene({id}:{id:number}){
  const n=c.zones[id].scene
  return <span className="scene" style={{backgroundPosition:(n%2)*100+'% '+Math.floor(n/2)*50+'%'}}/>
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
