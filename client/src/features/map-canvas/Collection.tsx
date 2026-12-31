import {useState} from 'react'
import {c,b} from '../../../session'
import type {View} from '../../../Adventure'
import type {Soul} from '../../../../server/combat'
import {Sprite} from './sprites'

const stats=['Vigor (HP)','Poder (ATQ)','Guarda (DEF)','Celeridade (VEL)']
export function Pillars({s}:{s:Soul}){
  const n=c.natures[s.nature]
  const bonus=(n.down<0?b.sovereignBonus:b.natureBonus)*100+'%'
  return <article className="pillars">
    <div className="line"><Sprite id={s.species} shiny={s.shiny}/><div><h3>{s.name} {s.shiny?'✦ '+c.variantName:''}</h3>
      <small>{c.rarities[s.rarity]} · Despertar Rúnico</small><b className={s.p===5?'titan':''}>P{s.p}</b></div>
      <div className="medal" title={s.shiny?"Nota de Alma · Astral de 6,00 a 10,00":"Nota de Alma · Normal de 0,00 a 6,00"} aria-label="Nota de Alma">{s.score.toFixed(2)}</div></div>
    <strong>Pureza de Essência · {s.purity.toFixed(1)}%</strong>
    <div className="purity">{c.purity.map((name,i)=><span key={name} title={name+' ≥ '+b.purityMin[i]+'%'} style={{width:((b.purityMin[i+1]??100)-b.purityMin[i])+'%'}}/>)}
      <i style={{left:s.purity+'%'}}/></div>
    <small className="line">0.0% <b>{c.purity[s.band]}</b> 100.0%</small>
    <strong>Sangue Ancestral · {s.total} / 124</strong>
    {s.ivs.map((v,i)=><div className="line" key={i}>{stats[i]}<progress max={31} value={v}/>{v}/31</div>)}
    <strong className={s.nature>=13?'pure':''}>Índole de Guerra · {n.name}</strong>
    <small>{n.up<0?'Neutra':'+'+bonus+' '+stats[n.up]+(n.down<0?'':' / −'+bonus+' '+stats[n.down])}</small>
  </article>
}
export function Inspect({s,label}:{s:Soul,label:string}){
  return <div className="inspect" tabIndex={0}>{label}
    <div role="tooltip"><Pillars s={s}/></div>
  </div>
}
export function Dex({live:{game}}:View){
  const [preview,set]=useState<number[]>([])
  return <div className="stack"><h2>Azeroth Dex · {c.heroes.length} heróis</h2>
    {c.rarities.map((r,k)=><section className="stack" key={r}><h3>{r}</h3><div className="soulGrid">
      {c.heroes.filter(h=>h.rarity===k).map(h=>{
        const shiny=preview.includes(h.id)
        const found=game.state.seen.includes(h.id)||game.heroes.some(i=>i.data.shiny&&i.data.species===h.id)
        return <div key={h.id} className="panel row"><Sprite id={h.id} shiny={shiny}/><div><b>{h.name}</b>
          <small>{c.zones.filter(z=>z.spawnTable.some(e=>e.hero===h.id)).map(z=>z.name).join(' · ')}</small>
          <button disabled={!found} onClick={()=>set(shiny?preview.filter(i=>i!==h.id):[...preview,h.id])}>{shiny?'Normal':found?c.variantName:c.variantName+' bloqueado'}</button></div></div>
      })}</div></section>)}
  </div>
}
