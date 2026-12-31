import {b,c,type Hero} from './session'
export const eligible=(h:Hero)=>h.position===null&&!h.locked&&!h.listed&&h.data.score>=b.temple.minScore
export const owned=(heroes:Hero[])=>new Set(heroes.map(h=>h.data.species).filter(id=>id>=0))
export type Filters=Record<string,string>
const options=[
  ['rarity','Raridade',c.rarities],['p','Despertar',c.awakening.map((v,i)=>'P'+(i+1)+' · '+v)],
  ['band','Pureza',c.purity],['nature','Índole',c.natures.map(n=>n.name)],
  ['zone','Região',c.zones.map(z=>z.name)],['state','Situação',['Equipe','Reserva','Protegido','Em leilão']]
] as const
export function matches(h:Hero,f:Filters){
  const d=h.data
  return (!f.rarity||d.rarity===+f.rarity)&&(!f.p||d.p===+f.p+1)&&(!f.band||d.band===+f.band)
    &&(!f.nature||d.nature===+f.nature)&&(!f.zone||c.zones[+f.zone].spawnTable.some(t=>t.hero===d.species))
    &&(!f.state||[h.position!==null,h.position===null,h.locked,h.listed][+f.state])
    &&(!f.astral||d.shiny)&&(!f.temple||eligible(h))&&(!f.iv||d.total>=+f.iv)&&(!f.score||d.score>=+f.score)
}
export function CollectionFilters({value:f,change}:{value:Filters,change:(v:Filters)=>void}){
  const set=(key:string,value:string)=>change({...f,[key]:value})
  return <details className="filters"><summary>Filtros da coleção · {Object.values(f).filter(Boolean).length} ativos</summary>
    <div>{options.map(([key,label,values])=><select key={key} aria-label={label} value={f[key]??''} onChange={e=>set(key,e.target.value)}>
      <option value="">{label}</option>{values.map((name,i)=><option key={i} value={i}>{name}</option>)}
    </select>)}
    <input type="number" aria-label="Nota mínima" placeholder="Nota mínima" step=".01" min={0} max={10} value={f.score??''} onChange={e=>set('score',e.target.value)}/>
    <input type="number" aria-label="Soma mínima de IVs" placeholder="IVs mínimos" min={0} max={124} value={f.iv??''} onChange={e=>set('iv',e.target.value)}/>
    <button aria-pressed={!!f.astral} onClick={()=>set('astral',f.astral?'':'1')}>✦ Astrais</button>
    <button aria-pressed={!!f.temple} onClick={()=>set('temple',f.temple?'':'1')}>Para o Templo</button>
    <button onClick={()=>change({})}>Limpar filtros</button></div>
  </details>
}
export function Comparison({a,b}:{a:Hero,b:Hero}){
  const values=(h:Hero)=>[h.data.score,h.data.p,h.data.purity,h.data.total,...h.stats]
  const left=values(a),right=values(b)
  return <div className="comparison">
    <small>Atributo</small><b>{a.data.name} #{a.id}</b><b>{b.data.name} #{b.id}</b>
    {['Nota','Despertar','Pureza %','IVs',...c.stats].map((label,i)=><div key={label}>
      <small>{label}</small>{[left,right].map((v,j)=><span key={j} className={v[i]>[right,left][j][i]?'higher':''}>{v[i].toFixed(i===0?2:i===2?1:0)}</span>)}
    </div>)}
  </div>
}
