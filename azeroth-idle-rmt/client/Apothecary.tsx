import {Relic} from './Insignia'
import {useState} from 'react'
import {Glyph} from './Glyph'
import {b,c,fmt} from './session'
import type {View} from './Adventure'
import {Modal} from './ui'

type Kind='potions'|'orbs'
export function Shop({live:{game:g,send,feed}}:View){
  const s=g.state
  const [kind,tab]=useState<Kind>('potions')
  const [tier,pick]=useState<number>()
  const [count,set]=useState(10)
  const auto=(changes:object)=>send('auto',{potion:s.potion,orb:s.orb,threshold:s.threshold,...changes})
  const cost=tier===undefined?0:b[kind][tier].cost
  const max=cost?Math.min(1000,Math.floor(g.wallet.gold/cost)):0
  const rates=feed?.rates(performance.now())
  const equippedTier=kind==='potions'?s.potion:s.orb
  const used=kind==='potions'?rates?.potions:rates?.orbs
  const perHour=rates&&rates.span>=15&&used?used*3600/rates.span:0
  const stock=s[kind][equippedTier]
  return <div className="stack pharmacy">
    <details className="autoRules">
      <summary>Auto-Poção · {s.threshold?s.threshold+'%':'Desligada'} <span>Orbe · {c.rarities[s.minRarity]}+</span></summary>
      <div className="panel controls">
      <div><h3>Auto-Poção</h3><small>Limite de vida da linha de frente · Recarga de {b.cooldown}s</small>
        <div className="row wrap">{[0,25,50,70].map(n=><button key={n} aria-pressed={s.threshold===n} onClick={()=>auto({threshold:n})}>{n?n+'%':'Desligada'}</button>)}</div>
      </div>
      <label>Raridade mínima para usar o orbe
        <select value={s.minRarity} onChange={e=>auto({minRarity:Number(e.target.value)})}>
          {c.rarities.map((name,i)=><option value={i} key={i}>{name}</option>)}
        </select>
        <small>Almas astrais sempre têm prioridade.</small>
      </label>
    </div>
    </details>
    <div className="switches">
      <button aria-pressed={kind==='potions'} onClick={()=>tab('potions')}><Glyph name="droplet"/>Poções de vida</button>
      <button aria-pressed={kind==='orbs'} onClick={()=>tab('orbs')}><Glyph name="orb"/>Orbes de captura</button>
    </div>
    <div className="stockStrip"><Glyph name="clock"/>{perHour?'Autonomia estimada · '+Math.floor(stock*60/perHour)+' min':'Consumo em análise · '+stock+' em estoque'}</div>
    {(['potions','orbs'] as const).map(k=><section key={k} hidden={k!==kind}>
      <div className="shelves">{b[k].map((v,i)=>{
        const key=k==='potions'?'potion':'orb'
        const equipped=s[key]===i
        return <article className={'supplyItem'+(equipped?' equipped':'')} key={i}>
          <Relic kind={k} tier={i}/><div className="stock">
            <h3>{c[k][i]}</h3><small>{'heal' in v?'Nv. '+v.min+'–'+v.max+' · +'+v.heal+' HP':'Chance base '+Math.round(v.chance*100)+'%'}</small>
            <small>Estoque · {fmt(s[k][i])}{'heal' in v?' · '+(v.heal/v.cost).toLocaleString('pt-BR',{maximumFractionDigits:1})+' HP/ouro':''}</small>
          </div>
          <div className="purchase"><b>{fmt(v.cost)} ouro</b>
            <button className="primary" aria-haspopup="dialog" aria-label={'Comprar '+c[k][i]} onClick={()=>{pick(i);set(g.wallet.gold>=10*v.cost?10:1)}}>Comprar</button>
          </div>
          <button className="equip" aria-label={'Usar '+c[k][i]} aria-pressed={equipped} onClick={()=>auto({[key]:i})}>{equipped?'Em uso':'Usar'}</button>
        </article>
      })}</div>
    </section>)}
    {tier!==undefined&&<Modal title={c[kind][tier]} close={()=>pick(undefined)}>
      <form className="stack" onSubmit={e=>{
        e.preventDefault()
        if(count<1||count>max||!Number.isInteger(count))return
        send('supply',{kind,tier,quantity:count,key:crypto.randomUUID()})
        pick(undefined)
      }}>
        <div className="row"><Relic kind={kind} tier={tier}/>Em estoque · {fmt(s[kind][tier])}</div><label>Quantidade · {fmt(cost)} ouro por unidade<input type="number" required min={1} max={max} value={count||''} onChange={e=>set(+e.target.value)}/></label>
        <div className="row wrap">{[1,10,100].map(n=><button type="button" key={n} disabled={n>max} onClick={()=>set(n)}>×{n}</button>)}
          <button type="button" disabled={!max} onClick={()=>set(max)}>Máx. {fmt(max)}</button></div>
        {tier===equippedTier&&perHour>0&&<div>
          <b>Após a compra · ≈ {Math.floor((stock+count)*60/perHour)} min de caça</b>
          <small>Completar estoque pelo consumo recente · {rates.span}s de amostra</small>
          <div className="row wrap">{[1,3,6].map(hours=>{
            const qty=Math.ceil(hours*perHour)-stock
            return <button key={hours} type="button" disabled={qty<=0||qty>max} onClick={()=>set(qty)}>{hours}h · {qty>0?fmt(qty):'Já tem'}</button>
          })}</div>
        </div>}
        <b>Total · {fmt(cost*count)} ouro</b>
        <small>{count>max?'Saldo insuficiente ou limite de 1.000 unidades excedido.':'Saldo após a compra · '+fmt(g.wallet.gold-cost*count)+' ouro'}</small>
        <button className="primary" disabled={!count||count>max}>Confirmar compra</button>
      </form>
    </Modal>}
  </div>
}
