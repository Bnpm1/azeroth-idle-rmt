import {useEffect,useRef,useState} from 'react'
import {FlaskConical,Orbit} from 'lucide-react'
import {c,b,fmt} from '../../../session'
import type {View} from '../../../Adventure'
import {Inspect} from './Collection'
import {run} from './engine'
import {rarities} from '../../../../shared/map'

export function Blessing({live}:Pick<View,'live'>){
  const state=live.game.state,ward=state.level===b.levelCap
  const seconds=Math.ceil(((ward?state.wardUntil:state.templeUntil)-Date.now())/1000)
  if(seconds<=0)return null
  return <b className="blessing">✦ {ward?c.wardName:'+'+b.temple.bonus*100+'% XP Global'} · {[Math.floor(seconds/3600),Math.floor(seconds/60)%60,seconds%60].map(x=>String(x).padStart(2,'0')).join(':')}</b>
}
export function MapCanvas({live,go}:View){
  const canvas=useRef<HTMLCanvasElement>(null)
  const [hide,setHide]=useState(false)
  const current=useRef({live,hide})
  current.current={live,hide}
  const {game,send}=live,s=game.state,a=s,z=c.zones[s.zone]
  const h=game.heroes.find(v=>v.position!==null&&v.hp>0)??game.heroes[0]
  useEffect(()=>run(canvas.current!,()=>current.current),[s.zone])
  const settings=(changes:object)=>send('auto',{potion:s.potion,orb:s.orb,threshold:s.threshold,...changes})
  function slot(pot:boolean){
    const stock=pot?'potions':'orbs',key=pot?'potion':'orb',tier=a[key]
    const price=b[stock][tier].cost
    return <section className="stack">
      <div className="line"><h3>{pot?<><FlaskConical/> Poção de Vida</>:<><Orbit/> Orbe de Captura</>}</h3><b>× {fmt(a[stock][tier])}</b></div>
      <div className="row wrap">
        <select aria-label={pot?'Tier da poção':'Tier do orbe'} value={tier} onChange={e=>settings({[key]:+e.target.value})}>
          {c[stock].map((v,i)=><option key={v} value={i}>{v} · {a[stock][i]}</option>)}
        </select>
        {pot?<label>Auto-Pot <select value={a.threshold} onChange={e=>settings({threshold:+e.target.value})}>
          {[0,25,50,70].map(v=><option key={v} value={v}>{v?v+'%':'Desligado'}</option>)}</select></label>:
          <label className="check"><input type="checkbox" checked={a.smart} onChange={()=>settings({smart:!a.smart})}/>Mestre / Ultra para Épico+, {c.variantName}</label>}
      </div>
      <div className="row wrap"><small>{price} ouro/un.</small>{[25,100,500].map(count=><button key={count} disabled={game.wallet.gold<price*count}
        title={fmt(price*count)+' ouro'} onClick={()=>send('supply',{kind:stock,tier,quantity:count,key:crypto.randomUUID()})}>+{count}</button>)}</div>
    </section>
  }
  const e=a.event
  const [revealed,reveal]=useState<number>()
  useEffect(()=>{
    if(e?.orb===undefined)return
    const timer=window.setTimeout(()=>reveal(e.at),810)
    return ()=>clearTimeout(timer)
  },[e?.at,e?.orb])
  const outcome=!e?'Buscando alvo…':!e.hp&&e.orb===undefined?s.last:
    c.heroes[e.target.id].name+' · '+(e.hp?fmt(e.hp)+' PV':revealed!==e.at?'Capturando…':e.caught?'Capturado':'Escapou')
  return <div className="fieldmap">
    <div className="line wrap"><div><small>Nv. {z.min} – {z.max} · {rarities[z.id].map(r=>z.max<=20&&r===2?'Chefe local':c.rarities[r]).join(' / ')}</small><h2>{z.name}</h2></div>
      <button onClick={()=>go('Mapas')}>Mapa-Múndi</button></div>
    <canvas ref={canvas} width={800} height={448} aria-label={'Exploração de '+z.name}/>
    <div className="row wrap">
      <button aria-pressed={!a.auto} onClick={()=>settings({auto:false})}>Explorar</button>
      <button aria-pressed={a.auto} onClick={()=>settings({auto:true})}>Auto-Caça</button>
      <label className="check"><input type="checkbox" checked={hide} onChange={()=>setHide(!hide)}/>Ocultar jogadores</label>
      <Inspect label="Inspecionar líder" s={h.data}/>
      <small>{fmt(h.hp)} / {fmt(h.stats[0])} PV</small>
    </div>
    <div className="line wrap"><small>{a.auto?outcome:'Explorar com WASD, setas ou clique · Ative Auto-Caça para capturar'}</small>
      {s.rest>0&&<b>Recuo · {s.rest}s</b>}</div>
    <div className="tactics">{slot(true)}{slot(false)}</div>
  </div>
}
