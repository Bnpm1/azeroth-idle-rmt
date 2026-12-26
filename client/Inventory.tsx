import {useState} from 'react'
import {Backpack,Shield,Star} from 'lucide-react'
import type {Item} from '../server/combat'
import {b,c,fmt} from './session'
import {effects,ItemIcon,Champion} from './ui'
import type {View} from './Adventure'

function label(i:Item){
  return i.data.name+(i.plus?' +'+i.plus:'')
}
function description(i:Item){
  return [label(i),c.rarities[i.data.rarity].name,i.bound?'Vinculado':i.binding,
    ...i.data.stats.map((v,k)=>v>0?c.stats[k]+' base +'+v:'').filter(Boolean),
    i.data.legend>=0?effects[c.legends[i.data.legend].proc]:''
  ].filter(Boolean).join(' · ')
}
export function Inventory({live:{game,hero:h,send},go}:View){
  const [selected,setSelected]=useState<number>()
  const [filter,setFilter]=useState(-2)
  const [quality,setQuality]=useState(0)
  const [page,setPage]=useState(0)
  const [protect,setProtect]=useState(false)
  const [confirm,setConfirm]=useState(false)
  const slots=[...c.slots,'Montaria']
  const worn=game.equipped.filter(i=>i.equipped===h.id)
  const bag=game.inventory.filter(i=>!i.equipped && (filter===-2||filter===i.slot)&&(!quality||i.data.rarity===quality)).reverse()
  const item=game.equipped.find(i=>i.id===selected)??game.inventory.find(i=>i.id===selected)
  const other=worn.find(i=>i.slot===item?.slot)
  const j=h.profession
  const last=Math.max(0,Math.ceil(bag.length/24)-1),offset=Math.min(page,last)*24
  function choose(i:Item){
    setSelected(i.id)
    setConfirm(false)
    setProtect(false)
    requestAnimationFrame(()=>document.querySelector('.details')?.scrollIntoView({block:'nearest'}))
  }
  function details(i:Item){
    const cost=b.upgradeGold[i.plus],chance=b.upgradeChance[i.plus]
    const data={item:i.id,version:i.version}
    const count=worn.filter(v=>v.data.tier===i.data.tier).length
    return <div className="panel stack details">
      <div className="line"><h3 className={'q'+i.data.rarity}><ItemIcon slot={i.slot}/> {label(i)}</h3><small>#{i.id}</small></div>
      <span>{c.rarities[i.data.rarity].name} · {i.binding} · {i.bound?'Vinculado':'Vincula ao equipar'}</span>
      {i.slot>=0&&<div className="metrics">{i.data.stats.map((v,k)=>v>0&&<span key={k}>{c.stats[k]} base <b>+{v}</b></span>)}</div>}
      {i.data.legend>=0&&<p>{Math.round(b.procRate*100)}% de chance · {effects[c.legends[i.data.legend].proc]}</p>}
      {i.data.tier>0&&<small>Conjunto T{i.data.tier} · {count} peças equipadas · {c.sets[i.data.tier-1].pieces.map((n,k)=>n+' peças +'+b.setPower[k]*100+'% poder').join(' · ')}</small>}
      {i.slot===-2?<button onClick={()=>go('Passe')}>Usar em conveniências</button>:other&&other.id!==i.id?
        <button onClick={()=>send('unequip',{item:other.id,version:other.version})}>Remover {label(other)} primeiro</button>:
        <button className="primary" onClick={()=>send(i.equipped?'unequip':'equip',data)}>{i.equipped?'Desequipar':i.bound?'Equipar':'Equipar e vincular'}</button>}
      {i.slot>=0&&(j.job!==4?<button onClick={()=>go('Profissões')}>Ver profissão de encantamento</button>:<>
        <h3><Star size={17}/> Encantamento</h3>
        <small>{j.dust} pós · {j.scrolls} pergaminhos</small>
        {cost?<><p>{Math.round(chance*100)}% de sucesso · {fmt(cost)} ouro e {b.upgradeDust} pó por tentativa.</p>
          {chance<1&&<label className="check"><input type="checkbox" disabled={!j.scrolls} checked={protect&&!!j.scrolls} onChange={e=>setProtect(e.target.checked)}/>
            Usar pergaminho para evitar perder {b.failureLoss} nível na falha</label>}
          <button disabled={j.dust<b.upgradeDust||game.wallet.gold<cost} onClick={()=>send('enchant',{...data,protect:protect&&!!j.scrolls})}>Melhorar para +{i.plus+1}</button></>:<p>Nível máximo</p>}
        {!i.equipped&&(confirm?<div className="stack">
          <p>Destruir {label(i)} para obter {i.data.rarity*b.dustYield} pós? A ação é permanente.</p>
          <div className="row"><button onClick={()=>setConfirm(false)}>Cancelar</button>
            <button className="danger" onClick={()=>{send('disenchant',data);setConfirm(false)}}>Confirmar destruição</button></div>
        </div>:<button className="danger" onClick={()=>setConfirm(true)}>Desencantar</button>)}
      </>)}
    </div>
  }
  return <div className="stack">
    <div className="panel">
      <div className="line"><h3><Shield/> Equipamento</h3><b>{fmt(h.gearScore)} GS</b></div>
      <div className="slots">
        <div className="paper">
          <Champion id={h.race}/><h3>{h.name}</h3><small>{c.classes[h.class].name} · {h.state.level}</small>
          {h.stats.map((v,k)=><div className="line" key={k}>{c.stats[k]} <b>{fmt(v)}</b></div>)}
        </div>
        {slots.map((name,k)=>{
        const slot=k===c.slots.length?-1:k
        const i=worn.find(e=>e.slot===slot)
        return <button key={k} title={i?description(i):name} className={i?"q"+i.data.rarity:""} aria-pressed={!!i&&selected===i.id} onClick={()=>{
          if(i) choose(i)
          else {
            setFilter(slot);setPage(0);setQuality(0);setSelected(undefined)
            requestAnimationFrame(()=>document.querySelector('.bag')?.scrollIntoView({block:'start'}))
          }
        }}><ItemIcon slot={slot}/><span><small>{name}</small><span className={i?'q'+i.data.rarity:''}>{i?label(i):'Vazio'}</span></span></button>
      })}</div>
    </div>
    {item&&details(item)}
    <div className="panel stack bag">
      <div className="line wrap"><h3><Backpack/> Mochila · {bag.length}</h3>
        <div className="row">
          <select aria-label="Filtrar espaço" value={filter} onChange={e=>{setFilter(+e.target.value);setPage(0)}}>
            <option value={-2}>Todos</option>{slots.map((name,i)=><option key={i} value={i===c.slots.length?-1:i}>{name}</option>)}
          </select>
          <select aria-label="Filtrar raridade" value={quality} onChange={e=>{setQuality(+e.target.value);setPage(0)}}>
            {c.rarities.map((r,i)=><option key={i} value={i}>{i?r.name:'Raridade'}</option>)}
          </select>
        </div>
      </div>
      {!bag.length&&<p>{quality||filter!==-2?'Nenhum item com esses filtros.':'O saque da Warband e os itens forjados aparecem aqui.'}</p>}
      <div className="tiles">{bag.slice(offset,offset+24).map(i=>
        <button key={i.id} title={description(i)} aria-pressed={selected===i.id} className={'loot q'+i.data.rarity} onClick={()=>choose(i)}>
          <ItemIcon slot={i.slot}/>{label(i)}<small>#{i.id}</small></button>)}</div>
      {last>0&&<div className="line"><button disabled={!offset} onClick={()=>setPage(offset/24-1)}>Anterior</button>
        {offset/24+1} / {last+1}<button disabled={page>=last} onClick={()=>setPage(page+1)}>Próxima</button></div>}
    </div>
  </div>
}
