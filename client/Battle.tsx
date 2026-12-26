import {useEffect,useId,useState} from 'react'
import {Meter,Modal,effects} from './ui'
import {useRealm} from './store'
import {c,fmt,type Hero} from './session'

export function Sigil({name,job,boss=false}:{name:string,job?:number,boss?:boolean}){
  const id=useId().replace(/:/g,'')
  const seed=Array.from(name).reduce((a,v)=>a+v.charCodeAt(0),0)
  const hue=job===undefined?boss?32:seed%55:job*39+180
  const tint='hsl('+hue+' 85% 68%)'
  const paths=['M22 14L50 42 78 14 68 40 50 52 32 40Z','M15 12Q30 45 50 30Q70 45 85 12L76 47 50 58 24 47Z','M10 44L28 14 31 37 50 48 69 37 72 14 90 44 50 64Z']
  return <svg viewBox="0 0 100 100" className="herald" role="img" aria-label={name}>
    <defs><linearGradient id={id}><stop stopColor="#483528"/><stop offset=".44" stopColor="#ffedb8"/><stop offset=".52" stopColor="#a17d50"/><stop offset="1" stopColor="#382417"/></linearGradient></defs>
    <g fill={'url(#'+id+')'} stroke="#1d1410" strokeWidth="2">
      <path d="M19 33L50 14 81 33 75 71 50 94 25 71Z"/>
      <path fill="#151320" d="M25 38L50 21 75 38 68 69 50 86 32 69Z"/>
      <path d={paths[(job??seed)%3]}/>
      {[-1,1].map(side=><g key={side} transform={'translate(50 0) scale('+side+' 1)'}>
        <path d="M0 50L21 43 18 67 6 78 10 62 0 57Z"/>
        <path fill={tint} d="M4 54L18 49 14 57 5 59Z"/>
        {boss&&<path d="M18 40Q43 42 45 5Q54 49 22 56Z"/>}
      </g>)}
      <path fill={tint} d="M50 13L57 28 50 41 43 28Z"/>
      {boss&&<path d="M30 28L25 4 42 17 50 1 58 17 75 4 70 28 50 20Z"/>}
    </g>
    {job!==undefined&&<text x="50" y="74" textAnchor="middle" fontSize="14" fill={tint}>{name[0]}</text>}
  </svg>
}

export function CombatFeed({hero,overlay=false}:{hero:Hero,overlay?:boolean}){
  const [filter,set]=useState('Todos')
  const hits=useRealm(s=>s.hits).filter(h=>h.hero===hero.id).reverse()
  const rows=hits.flatMap((h,i)=>{
    const k=h.at+'-'+i
    return [
      {kind:h.critical?'Crítico':'Ataque',value:fmt(h.damage),at:h.at,skill:h.skill+' → '+h.mob,k:k+'d'},
      ...h.healing>0?[{kind:'Cura',value:'+'+fmt(h.healing),at:h.at,skill:h.skill,k:k+'h'}]:[],
      ...h.proc?[{kind:'Lendário',value:effects[h.proc],at:h.at,skill:h.skill,k:k+'p'}]:[]
    ]
  })
  if(overlay)return <div className="floaters" aria-hidden="true">
    {rows.filter(v=>v.at===hits[0]?.at).map((v,i)=><strong key={v.k} data-kind={v.kind}
      style={{animationDelay:i*.13+'s'}}>{v.value}{v.kind==='Crítico'?'!':''}</strong>)}
  </div>
  return <section className="panel">
    <div className="line wrap"><h3>Registro de combate</h3>
      <select value={filter} aria-label="Filtrar combate" onChange={e=>set(e.target.value)}>
        {['Todos','Ataque','Crítico','Cura','Lendário'].map(f=><option key={f}>{f}</option>)}
      </select></div>
    <div className="log" tabIndex={0}>
      {rows.filter(v=>filter==='Todos'||filter===v.kind).map(v=><div key={v.k} data-kind={v.kind}>
        <time>{new Date(v.at).toLocaleTimeString('pt-BR')}</time> {v.skill} · {v.kind} {v.value}</div>)}
      {!rows.some(v=>filter==='Todos'||filter===v.kind)&&<small>Aguardando eventos…</small>}
    </div>
  </section>
}

export function Replay({done}:{done:(text:string)=>void}){
  const fight=useRealm(s=>s.replay)
  const [second,set]=useState(0)
  useEffect(()=>{
    if(!fight||second>=fight.timeline.length-1)return
    const timer=setTimeout(()=>set(n=>n+1),1000)
    return ()=>clearTimeout(timer)
  },[fight,second])
  if(!fight)return null
  const end=second>=fight.timeline.length-1
  function close(){
    done(fight!.verdict)
    useRealm.setState({replay:undefined})
    set(0)
  }
  return <Modal title={fight.name} close={close}>
    <div className="stack text-center">
      <Sigil name={fight.name} boss/>
      <small>Reprodução · Última tentativa</small>
      <Meter value={fight.timeline[second]} max={fight.timeline[0]} color="red"/>
      <b>{fmt(fight.timeline[second])} PV</b>
      <span>Enrage em {fight.limit-second} s</span>
      <Meter value={fight.limit-second} max={fight.limit}/>
      {end&&<h3>{fight.verdict}</h3>}
      <button onClick={close}>{end?'Continuar':'Pular reprodução'}</button>
    </div>
  </Modal>
}
