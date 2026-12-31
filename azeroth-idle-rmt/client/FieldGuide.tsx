import {useSwipe} from './swipe'
import {useEffect,useRef,useState} from 'react'
import {c} from './session'
import {useRealm} from './store'
import {Avatar,Modal,rarityInk} from './ui'
import {Encounter} from './render/Encounter'

const normalize=(s:string)=>s.trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'')
export const regions=c.heroes.map(h=>c.zones.filter(z=>z.spawnTable.some(row=>row.hero===h.id)))
export function findEntries(term:string,rarity:string,zone:string){
  const key=normalize(term)
  return c.heroes.filter(h=>(!rarity||h.rarity===Number(rarity))&&
    (!zone||regions[h.id].some(z=>z.id===Number(zone)))&&
    (normalize(h.name).includes(key)||regions[h.id].some(z=>normalize(z.name).includes(key))))
}

export function FieldGuide({initial,close,collection,areaId}:{areaId?:number,collection?:Set<number>,initial:number,close:()=>void}){
  const [id,select]=useState(initial)
  const [query,search]=useState('')
  const [rarity,rank]=useState('')
  const [zone,travel]=useState(areaId?.toString()??'')
  const [astral,toggle]=useState(false)
  const [classic,setClassic]=useState(false)
  const [illustrated,onlyArt]=useState(false)
  const [sequence,setSequence]=useState(0)
  const [frame,freeze]=useState<number>()
  const [missing,limit]=useState(false)
  const grid=useRef<HTMLDivElement>(null)
  const list=findEntries(query,rarity,zone).filter(h=>(!illustrated||h.sprite)&&(!missing||!collection?.has(h.id)))
  const hero=list.find(h=>h.id===id)??list[0]
  const area=hero&&(regions[hero.id].find(z=>zone?z.id===Number(zone):normalize(z.name).includes(normalize(query)))??regions[hero.id][0])
  const index=list.indexOf(hero)
  const still=hero?.sprite&&!classic?frame:undefined
  const swipe=useSwipe(step=>{if(list.length>1)select(list[(index+step+list.length)%list.length].id)})
  useEffect(()=>{
    const box=grid.current
    const active=box?.querySelector<HTMLButtonElement>('[aria-pressed=true]')
    if(!box||!active)return
    if(active.offsetTop<box.scrollTop||active.offsetTop+active.offsetHeight>box.scrollTop+box.clientHeight)
      box.scrollTop=active.offsetTop-24
  },[hero,index])
  return <Modal title="Guia de Azeroth" close={close}>
    <div className="guide">
      <div className="guideFilters">
        <input type="search" aria-label="Buscar no guia" placeholder="Herói ou região" value={query} onChange={e=>search(e.target.value)}/>
        <select aria-label="Raridade do guia" value={rarity} onChange={e=>rank(e.target.value)}>
          <option value="">Raridades</option>{c.rarities.map((r,i)=><option key={r} value={i}>{r}{collection?' · '+c.heroes.filter(h=>h.rarity===i&&collection.has(h.id)).length+'/'+c.heroes.filter(h=>h.rarity===i).length:''}</option>)}
        </select>
        <select aria-label="Região do guia" value={zone} onChange={e=>travel(e.target.value)}>
          <option value="">Regiões</option>{c.zones.map(z=><option key={z.id} value={z.id}>{z.name}{collection?' · '+z.spawnTable.filter(t=>collection.has(t.hero)).length+'/'+z.spawnTable.length:''}</option>)}
        </select>
      </div>
      <div className="guideTools">
        <button aria-pressed={illustrated} onClick={()=>onlyArt(!illustrated)}>Arte individual · {c.heroes.filter(h=>h.sprite).length}</button>
        {collection&&<button aria-pressed={missing} onClick={()=>limit(!missing)}>
          Só os que faltam <small>· {collection.size}/{c.heroes.length} na Box</small>
        </button>}
      </div>
      {hero?<><div className="guideArt" {...swipe}><Encounter zone={area.id} id={hero.id} astral={astral} classic={classic} frame={still} sequence={hero.sprite&&!classic?sequence:0}/>
        <div className="location">{area.name} · Nv. {area.min}–{area.max}</div>
        <button disabled={list.length===1} aria-label="Anterior" onClick={()=>select(list[(index+list.length-1)%list.length].id)}>‹</button>
        <button disabled={list.length===1} aria-label="Próximo" onClick={()=>select(list[(index+1)%list.length].id)}>›</button>
      </div>
      {still!==undefined&&<div className="filmstrip">
        <button aria-label="Quadro anterior" onClick={()=>freeze((still+23)%24)}>−</button>
        <label>{still<4?'Repouso':still<12?'Preparação':still===12?'Impacto':still<16?'Retorno':still<20?'Reação':still===20?'Elevação':still===21?'Vitória':still===22?'Queda':'Derrota'} · {still+1}/24
          <input type="range" min="0" max="23" aria-label="Quadro da animação" value={still} onChange={e=>freeze(+e.target.value)}/>
        </label>
        <button aria-label="Quadro seguinte" onClick={()=>freeze((still+1)%24)}>+</button>
      </div>}
      <div className="line wrap guideActions">
        <div><h3>{hero.name}</h3><b style={{color:rarityInk[hero.rarity]}}>{c.rarities[hero.rarity]}</b> · {index+1} de {list.length}</div>
        {hero.sprite&&!classic&&still===undefined&&<select className="guideSequence" aria-label="Sequência de animação" value={sequence} onChange={e=>setSequence(Number(e.target.value))}>
          <option value={0}>Ataque</option><option value={5}>Vitória</option><option value={4}>Derrota</option>
        </select>}
        {hero.sprite&&!classic&&<button aria-pressed={still!==undefined} onClick={()=>freeze(still===undefined?12:undefined)}>{still===undefined?'Quadros':'Animar'}</button>}
        {hero.sprite&&<button aria-pressed={classic} onClick={()=>setClassic(!classic)}>Arte anterior</button>}
        <button aria-pressed={astral} onClick={()=>toggle(!astral)}>✦ Astral</button>
      </div>
      {collection&&<button onClick={()=>{close();useRealm.getState().preview(area.id,hero.id)}}>Ver no mapa · {area.name}</button>}
      <div className="guideList" ref={grid}>{list.map(h=><button key={h.id} aria-label={h.name} aria-pressed={h===hero} data-owned={collection?.has(h.id)} title={h.name} onClick={()=>select(h.id)}><Avatar species={h.id} shiny={false}/></button>)}</div></>:
        <div className="line wrap">Nenhum encontro encontrado.<button onClick={()=>{travel('');search('');rank('');limit(false);onlyArt(false)}}>Limpar filtros</button></div>}
    </div>
  </Modal>
}
