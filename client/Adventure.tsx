import {MapCanvas} from './src/features/map-canvas'
import {Sprite} from './src/features/map-canvas/sprites'
import {Pillars} from './src/features/map-canvas/Collection'
import {rarities} from '../shared/map'
import {dailyXPFactor} from '../shared/progression'
import {useState} from 'react'
import {b,c,fmt,type Live,type Hero} from './session'
export type Page='Legado'|'Azeroth Dex'|'Combate'|'Mapas'|'Box'|'Alquimia'|'Templo'|'Mercado'|'Passe'|'Carteira'|'VIP'
export type View={live:Live,go:(page:Page)=>void}
type Data=Hero['data']

export function Avatar({species,shiny}:{species:number,shiny:boolean}){
  return <span className="avatar"><Sprite id={species} shiny={shiny}/></span>
}
export function Details({d}:{d:Data}){
  return <Pillars s={d}/>
}
export function Combat({live,go}:View){
  const {game:g,hero}=live
  const today=g.state.xpDay===Math.floor(Date.now()/86400000)?g.state.dailyKills:0
  const nextXP=(100*dailyXPFactor(today+1)).toLocaleString('pt-BR',{maximumFractionDigits:2})
  const s=g.state
  return <div className="stack">
    <MapCanvas live={live} go={go}/>
    <div className="line"><span>{s.kills} abates</span><span>{g.nextXp?s.xp+' / '+g.nextXp+' XP':'Nível máximo'}</span></div>
    {s.level===b.levelCap&&<details className="panel">
      <summary>Manutenção de expedição · {g.upkeep.exempt>0?'Isenta por mais '+fmt(g.upkeep.exempt)+' de ouro':g.upkeep.rate+'% sobre o excedente'}</summary>
      <p>Os primeiros {fmt(b.upkeep.grace)} de ouro de abates no nível {b.levelCap} são isentos.
        Depois, a manutenção desconta {b.upkeep.percent}% apenas da parcela que ultrapassar {fmt(b.upkeep.dailyAllowance)} de ouro de abates no dia UTC, com ou sem Égide.
        Acima de {fmt(b.upkeep.advancedAt)} acumulados no nível {b.levelCap}, a alíquota sobre a nova parcela excedente passa para {b.upkeep.advancedPercent}%.</p>
      <small>Ouro de caça acumulado no nível {b.levelCap} · {fmt(s.endgameGold)}.</small>
      <small>Ouro bruto de caça hoje · {fmt(g.upkeep.today)}. Isenção diária restante · {fmt(g.upkeep.dailyLeft)}. Reinicia às 00h UTC.</small>
      <small>Isenção inicial restante · {fmt(g.upkeep.graceLeft)}. As duas isenções valem ao mesmo tempo.</small>
    </details>}
    {s.level===c.zones[s.zone].max&&s.level<b.levelCap&&<div className="line panel wrap">
      <div><b>Limite de nível da zona</b><small>Viaje para continuar ganhando XP e aproveitar o bônus do Templo.</small></div>
      <button onClick={()=>go('Mapas')}>Ver mapas</button>
    </div>}
    {s.level>=b.progression.fatigueLevel&&s.level<b.levelCap&&<div className="panel">
      <b>XP diário · {today} abates · Próximo abate com XP rende {nextXP}% da base</b>
      <small>Ganho integral até {b.progression.fullKills} abates. Nos {b.progression.taperKills} seguintes, o ganho cai aos poucos até {b.progression.tail*100}%. Reinicia às 00h UTC. Ouro e capturas continuam iguais.</small>
    </div>}
    <div className="panel stack"><Details d={hero.data}/><div className="line wrap">{hero.stats.map((v,i)=><b key={i}>{c.stats[i]} {v}</b>)}</div></div>
  </div>
}
export function Maps({live:{game:{state:s},send},go}:View){
  return <div className="collection">{[...c.zones].sort((a,b)=>a.min-b.min).map(z=>
    <section key={z.id} className="panel stack"><h3>{z.name}</h3><b>Nv. {z.min}–{z.max} · {s.zoneKills[z.id]??0} abates</b>
      <b>{rarities[z.id].map(r=>z.max<=20&&r===2?'Chefe local':c.rarities[r]).join(' · ')}</b>
      <div>{z.spawnTable.map(({hero})=><small key={hero} style={{color:c.rarityColors[c.heroes[hero].rarity]}}>{c.heroes[hero].name}</small>)}</div>
      <button disabled={!!s.rest||s.zone===z.id||s.level<z.min} onClick={()=>{send('map',{zone:z.id});go('Combate')}}>{s.zone===z.id?'Zona atual':s.level<z.min?'Bloqueada':'Viajar'}</button>
    </section>)}</div>
}
export function Shop({live:{game:g,send}}:View){
  const s=g.state
  const auto=(changes:object)=>send('auto',{potion:s.potion,orb:s.orb,threshold:s.threshold,...changes})
  return <div className="stack">
    <button disabled={s.trainedUntil>Date.now()} onClick={()=>send("train")}>{s.trainedUntil>Date.now()?"Treino ativo":"Treinar por "+b.training.unit*s.level*s.level+" ouro"} · +{b.training.bonus*100}% dano por {b.training.hours}h</button>
    <div className="panel stack"><h3>Auto-Poção</h3><small>Cura a linha de frente abaixo do limite escolhido. Recarga de {b.cooldown} segundos.</small>
      <div className="line wrap">{[0,25,50,70].map(n=><button key={n} aria-pressed={s.threshold===n} onClick={()=>auto({threshold:n})}>{n?n+'%':'Desligada'}</button>)}</div></div>
    {(['potions','orbs'] as const).map(kind=><section key={kind} className="stack">
      <h2>{kind==='potions'?'Poções de vida':'Orbes de captura'}</h2>
      {kind==='orbs'&&<div className="panel stack">
        <label>Raridade mínima para usar o orbe</label>
        <select aria-label="Raridade mínima para usar o orbe" value={s.minRarity} onChange={e=>auto({minRarity:Number(e.target.value)})}>
          {c.rarities.map((name,i)=><option value={i} key={i}>{name}</option>)}
        </select>
        <small>Almas astrais sempre têm prioridade. O Orbe Mestre garante a captura de uma alma manifestada.</small>
      </div>}
      {b[kind].map((v,tier)=>{
        const key=kind==='potions'?'potion':'orb'
        return <div className="panel line wrap" key={tier}><div><b>{c[kind][tier]} × {s[kind][tier]}</b>
          <small>{'heal' in v?'Nv. '+v.min+'–'+v.max+' · +'+v.heal+' HP':'Chance base '+Math.round(v.chance*100)+'%'} · {v.cost} ouro</small></div>
          <div className="row wrap"><button aria-pressed={s[key]===tier} onClick={()=>auto({[key]:tier})}>{s[key]===tier?'Em uso':'Usar'}</button>
          {[1,10].map(quantity=><button key={quantity} disabled={g.wallet.gold<v.cost*quantity} onClick={()=>send('supply',{kind,tier,quantity,key:crypto.randomUUID()})}>Comprar ×{quantity}</button>)}</div></div>
      })}</section>)}
  </div>
}
export function Box({live:{game:g,send},go}:View){
  const team=g.heroes.filter(h=>h.position!==null).map(h=>h.id)
  const update=(ids:number[])=>send('team',{ids})
  const [query,search]=useState('')
  const [order,sort]=useState('team')
  const cutoff=g.state.releaseBelow??0
  const [limit,setLimit]=useState((cutoff||b.temple.minScore).toFixed(2))
  const results=g.heroes.filter(h=>h.data.name.toLowerCase().includes(query.trim().toLowerCase()))
  if(order==='score')results.sort((a,b)=>b.data.score-a.data.score)
  if(order==='latest')results.sort((a,b)=>b.id-a.id)
  return <div className="stack"><div className="line wrap"><h3>{g.heroes.length} / {g.capacity} heróis</h3>
    <button onClick={()=>go('Legado')}>Expandir Box · Vínculos</button></div>
    <section className="panel stack">
      <div className="line wrap"><b>Liberação automática · {cutoff?'abaixo de '+cutoff.toFixed(2).replace('.',','):'desligada'}</b>
        <small>{g.state.released??0} liberados</small></div>
      <small>Libera apenas novas duplicatas abaixo da nota, inclusive offline. Preserva o primeiro exemplar, {c.variantName}, P5, Lendário e Mítico. Não afeta heróis já guardados.</small>
      {g.heroes.length>=g.capacity&&<p>Box cheia. Libere uma vaga manualmente para retomar as capturas.</p>}
      <form className="line wrap" onSubmit={e=>{
        e.preventDefault()
        const below=Math.round(Number(limit)*100)
        const warning=below>b.temple.minScore*100?' Isso inclui heróis elegíveis para o Templo.':''
        if(confirm('Liberar permanentemente novas duplicatas com nota abaixo de '+(below/100).toFixed(2).replace('.',',')+'?'+warning))
          send('autoRelease',{below})
      }}>
        <label>Nota mínima para guardar
          <input type="number" min="0.01" max="10" step="0.01" value={limit} required onChange={e=>setLimit(e.target.value)}/>
        </label>
        <button disabled={Math.round(Number(limit)*100)===Math.round(cutoff*100)}>{cutoff?'Salvar limite':'Ativar'}</button>
        {cutoff>0&&<button type="button" onClick={()=>send('autoRelease',{below:0})}>Desligar</button>}
      </form>
    </section>
    <div className="line"><input type="search" placeholder="Buscar herói" aria-label="Buscar herói" value={query} onChange={e=>search(e.target.value)}/>
      <select aria-label="Ordenar Box" value={order} onChange={e=>sort(e.target.value)}>
        <option value="team">Equipe primeiro</option><option value="score">Maior nota</option><option value="latest">Mais recentes</option>
      </select>
    </div>
    <div className="collection">{results.map(({id,version,data,position,locked,listed,hp,bond})=>{
      const rest=team.filter(n=>n!==id)
      return <div key={id} className="panel stack">
        <small>#{id} · {listed?'Em leilão':position===null?'Reserva':'Posição '+(position+1)} · {hp} HP · Vínculo {bond??0}</small>
        <Details d={data}/>
        {!listed&&<div className="row wrap">
          <button disabled={position===null?team.length>=b.teamLimit:team.length===1} onClick={()=>update(position===null?[...team,id]:rest)}>{position===null?'Ativar':'Reservar'}</button>
          {position!==null&&position>0&&<button onClick={()=>update([id,...rest])}>Frente</button>}
          {data.species>=0&&!data.recruit&&<button onClick={()=>send('lock',{id,version,locked:!locked})}>{locked?'Desbloquear':'Proteger'}</button>}
          {!locked&&position===null&&<button onClick={()=>confirm('Libertar definitivamente '+data.name+' #'+id+'?')&&send('release',{id,version})}>Libertar</button>}
        </div>}
      </div>
    })}</div></div>
}
export function Temple({live:{game:g,send}}:View){
  const [selection,set]=useState<number[]>([])
  const t=b.temple,eligible=g.heroes.filter(h=>!h.listed&&!h.locked&&h.position===null&&!h.data.shiny&&h.data.score>=t.minScore)
  const ids=selection.filter(id=>eligible.some(h=>h.id===id))
  const ward=g.state.level===b.levelCap
  const fee=ward?g.wardQuote.fee:t.fee
  const ritual=ward?t.ward:t,until=ward?g.state.wardUntil:g.state.templeUntil
  const blocked=ward?until>Date.now():until>Date.now()+(t.maxHours-t.hours)*3600000
  const name=ward?c.wardName:'Bênção de XP'
  return <section className="panel stack altar">
    <h2>✦ {name}</h2>
    {ward?<p>Nível máximo atingido. Durante {ritual.hours}h, o recuo após derrota dura {t.ward.respawn}s em vez de {b.respawn}s. A bênção não acumula e não se renova automaticamente.</p>
      :<p>+{t.bonus*100}% de XP durante {t.hours}h. Limite de {t.maxHours}h.</p>}
    <p>O ritual consome {t.count} reservas não astrais desbloqueadas com nota ≥ {t.minScore.toFixed(2)} e {fmt(fee)} de ouro.</p>
    {ward&&<div className="panel stack">
      <div className="line wrap"><strong>Ouro de abates de ontem (UTC)</strong><b>{fmt(g.wardQuote.earned)}</b></div>
      <div className="line wrap"><span>Preço base</span><b>{fmt(t.ward.minFee)}</b></div>
      <div className="line wrap"><span>Adicional por caça</span><b>+{fmt(fee-t.ward.minFee)}</b></div>
      <small>O adicional é de {t.ward.percent}% sobre a parcela acima de {fmt(t.ward.allowance)} de ouro. O total é limitado a {fmt(t.ward.maxFee)} por ativação. O preço muda à meia-noite UTC. Vendas e transferências não entram na conta.</small>
    </div>}
    {!ward&&g.state.level===c.zones[g.state.zone].max&&<b>Você atingiu o teto desta zona. Viaje antes de iniciar o ritual.</b>}
    <small>O tempo do ritual continua correndo offline. O servidor credita as últimas {g.vip?b.offlineHours.vip:b.offlineHours.free} horas da ausência.</small>
    {until>Date.now()&&<b>Ativo até {new Date(until).toLocaleString('pt-BR')}</b>}
    <div className="runes">{Array.from({length:t.count},(_,k)=>{
      const h=eligible.find(h=>h.id===ids[k])
      return <button key={k} disabled={!h} aria-label={h?'Retirar '+h.data.name:'Runa '+(k+1)} onClick={()=>set(ids.filter(id=>id!==h?.id))}>
        {h?<Sprite id={h.data.species} shiny={h.data.shiny}/>:k+1}</button>
    })}</div>
    <button onClick={()=>set(eligible.filter(h=>!h.bond&&(!ward||(h.data.p<5&&h.data.rarity<4))).sort((a,b)=>a.data.rarity-b.data.rarity||a.id-b.id).slice(0,t.count).map(h=>h.id))}>
      Auto-Preencher {t.count} Heróis (Nota ≥ {t.minScore.toFixed(2)}, Menor Raridade Primeiro)</button>
    <small>O preenchimento automático preserva heróis com vínculo{ward?' e também P5, Lendários e Míticos':''}.</small>
    <h3>Reservas elegíveis · {eligible.length}</h3>
    <div className="row wrap">{eligible.map(({id,data:d,bond})=><button key={id} disabled={ids.length>=t.count&&!ids.includes(id)} aria-pressed={ids.includes(id)} onClick={()=>set(ids.includes(id)?ids.filter(n=>n!==id):[...ids,id])}>
      #{id} {d.name} · P{d.p} · {d.score.toFixed(2)}{bond?' · Vínculo '+bond:''}</button>)}</div>
    <button className="primary" disabled={blocked||ids.length!==t.count||g.wallet.gold<fee} onClick={()=>{
      if(confirm('Ativar '+name+' por '+ritual.hours+'h? Sacrificar permanentemente '+ids.map(id=>'#'+id+' '+g.heroes.find(h=>h.id===id)?.data.name).join(', ')+' e '+fmt(fee)+' ouro?')){send(ward?'ward':'sacrifice',ward?{ids,expectedFee:fee}:{ids});set([])}
    }}>Sacrificar {ids.length}/{t.count} · {fmt(fee)} ouro</button>
  </section>
}
