import {useState,type CSSProperties} from 'react'
import {Avatar} from './ui'
import {atlasUrl} from './render/atlas'
import {cadence} from './render/motion'

export function Showpiece({id,lead=false,astral=false}:{id:number,lead?:boolean,astral?:boolean}){
  const [ready,show]=useState(false)
  const size=lead?144:96
  const strip=atlasUrl(id,astral)
  return <span className="showpiece" style={{'--tempo':cadence(id)*7+'ms'} as CSSProperties}>
    <picture>
      {lead&&<source media="(max-width:760px) and (max-height:750px)" srcSet={strip}/>}
      <img className={lead?'poseStrip leadPose':'poseStrip'} alt="" width={size} height={size}
        hidden={!ready} src={lead?'/gallery/'+id+'-lead.webp':strip}
        onLoad={()=>show(true)} onError={()=>show(false)}/>
    </picture>
    {!ready&&<Avatar species={id} shiny={astral}/>}
  </span>
}
