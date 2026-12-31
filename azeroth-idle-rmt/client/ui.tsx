import catalog from '../shared/data/azeroth-catalog.json'
export const rarityInk=catalog.rarityColors.map((color,i)=>i===2?'#76c3ff':i===3?'#d59aff':color)
import {useLayoutEffect,useRef,type ReactNode} from 'react'
import {X} from './Glyph'

export function Meter({value,max,color='gold'}:{value:number,max:number,color?:string}){
  return <div role="meter" aria-label={color==="red"?"Vida do inimigo":color==="green"?"Vida":color==="xp"?"Experiência":"Progresso"} aria-valuenow={value} aria-valuemin={0} aria-valuemax={max} className={"meter "+color}><span style={{width:Math.min(100,100*value/max)+'%'}}/></div>
}
const dialogs=new Set<HTMLDialogElement>()
function syncDialogs(){
  const top=Array.from(dialogs).at(-1)
  dialogs.forEach(d=>d.toggleAttribute('data-front',d===top))
  document.dispatchEvent(new Event('realm-modal'))
}
export function Modal({title,close,children}:{title:string,close:()=>void,children:ReactNode}){
  const ref=useRef<HTMLDialogElement>(null)
  useLayoutEffect(()=>{
    const dialog=ref.current!
    const trigger=document.activeElement
    dialog.showModal()
    dialogs.add(dialog)
    syncDialogs()
    return ()=>{
      dialog.close()
      dialogs.delete(dialog)
      syncDialogs()
      if(trigger instanceof HTMLElement&&trigger.isConnected)trigger.focus({preventScroll:true})
    }
  },[])
  return <dialog aria-label={title} ref={ref} onCancel={e=>{e.preventDefault();close()}}>
    <div className="line"><h2>{title}</h2><button className="icon" aria-label="Fechar" onClick={close}><X/></button></div>
    {children}
  </dialog>
}

export function Avatar({species,shiny}:{species:number,shiny:boolean}){
  const index=species+1
  const offset=-(Math.floor(index/12)+(shiny?8:0))*48
  return <span className="avatar" aria-hidden="true" style={{backgroundPosition:(-index%12*48)+'px '+offset+'px'}}/>
}
