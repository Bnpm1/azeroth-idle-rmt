import {dailyXPFactor} from '../shared/progression'
import {useId,useState} from 'react'
import {b,c,type Live,type Hero} from './session'
import {Meter,Scene} from './ui'
export type Page='Combate'|'Mapas'|'Box'|'Alquimia'|'Templo'|'Mercado'|'Passe'|'Carteira'|'VIP'
export type View={live:Live,go:(page:Page)=>void}
type Data=Hero['data']

export function Avatar({species,shiny}:{species:number,shiny:boolean}){
  const def=c.heroes[species]??c.heroes[0]
  const [cloth,trim]=shiny?def.shinyPalette:def.normalPalette
  const filterId=useId()
  if(def.sprite){
    const filtered=shiny||def.lightBackdrop
    const channel=(i:number)=>[0,...[cloth,trim].map(hex=>parseInt(hex.slice(i,i+2),16)/255),1].join(' ')
    return <svg className="avatar" viewBox="0 0 120 146" aria-label={def.name}>
      {filtered&&<filter id={filterId} colorInterpolationFilters="sRGB">
        {/* Fade the baked-in light checkerboard before applying the astral palette. */}
        {def.lightBackdrop&&<feColorMatrix type="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  -1 -2 -1 0 3.4"/>}
        {shiny&&<><feColorMatrix type="saturate" values="0"/>
        <feComponentTransfer>
          <feFuncR type="table" tableValues={channel(1)}/>
          <feFuncG type="table" tableValues={channel(3)}/>
          <feFuncB type="table" tableValues={channel(5)}/>
        </feComponentTransfer></>}
      </filter>}
      <ellipse cx="60" cy="136" rx="48" ry="8" fill={trim} opacity=".65"/>
      <ellipse cx="60" cy="136" rx="44" ry="6" fill={cloth}/>
      <image href={'/sprites/'+def.sprite+'.png'} width="120" height="137" preserveAspectRatio="xMidYMax meet"
        filter={filtered?'url(#'+filterId+')':undefined}/>
    </svg>
  }
  const i=def.portrait
  return <svg className="avatar" viewBox="0 0 120 146" aria-hidden>
    <path d="M40 43 Q14 48 9 81 L3 138 Q60 151 117 138 L111 81 Q106 48 80 43" fill={cloth} stroke={trim} strokeWidth="3"/>
    <path d="M39 55 L24 136 L96 136 L81 55Z" fill="#101426" opacity=".55"/>
    <path d="M36 52 L60 78 L84 52 L79 102 L92 137 L28 137 L41 102Z" fill={cloth} stroke={trim} strokeWidth="3"/>
    <path d="M39 48 L7 57 L1 76 L30 81 L43 68 M81 48 L113 57 L119 76 L90 81 L77 68 M40 98 H80 V105 H40Z" fill={trim} stroke="#171824" strokeWidth="2"/>
    <svg x="32" y="2" width="56" height="56" viewBox={i%4*100+' '+Math.floor(i/4)*100+' 100 100'} style={{clipPath:'circle(49%)'}}>
      <image href="/races.webp" width="400" height="200" preserveAspectRatio="none"/>
    </svg>
    <circle cx="60" cy="30" r="28" fill="none" stroke={trim} strokeWidth="3"/>
    <path d="M60 69 L69 83 L60 97 L51 83Z" fill={trim} stroke="white"/>
  </svg>
}
export function Details({d}:{d:Data}){
  const sign=c.natures[d.nature]
  return <div className="stack">
    <div className="row"><Avatar {...d}/><div>
      <b style={{color:c.rarityColors[d.rarity]}}>{d.shiny?'✦ Astral · ':''}{c.rarities[d.rarity]} · P{d.p} {c.awakening[d.p-1]}</b>
      <h3>{d.name} · {d.score.toFixed(2)}</h3>
      <small>{sign.name} · {sign.up<0?'Neutra':c.stats[sign.up]+(sign.down<0?' +8%':' +10% / '+c.stats[sign.down]+' −10%')}</small>
    </div></div>
    <div>Pureza · {d.purity.toFixed(1)}% · {c.purity[d.band]}
      <div className="ruler">{b.purityMin.map(n=><i key={n} style={{left:n+'%'}}/>)}<strong style={{left:d.purity+'%'}}/></div>
    </div>
    <div>Sangue Ancestral · {d.total}/124 · {(d.total/1.24).toFixed(1)}%
      <div className="grid grid-cols-2 gap-x-4">{d.ivs.map((iv,i)=><div key={i}><small>{c.stats[i]} · {iv}/31</small><Meter value={iv} max={31}/></div>)}</div>
    </div>
  </div>
}
export function Combat({live:{game:g,hero},go}:View){
  const today=g.state.xpDay===Math.floor(Date.now()/86400000)?g.state.dailyKills:0
  const nextXP=(100*dailyXPFactor(today+1)).toLocaleString('pt-BR',{maximumFractionDigits:2})
  const s=g.state,e=s.enemy,front=g.heroes.find(h=>h.position!==null&&h.hp)
  return <div className="stack">
    <section className="arena"><Scene id={s.zone}/>
      <div className="line"><span>{s.kills} abates</span><span>{g.nextXp?s.xp+' / '+g.nextXp+' XP':'Nível máximo'}</span></div>
      <div className="line">
        {front&&<div><Avatar {...front.data}/>{front.data.name}<Meter value={front.hp} max={front.stats[0]} color="green"/>{front.hp} / {front.stats[0]} HP</div>}
        {e&&<div><Avatar {...e}/>{e.shiny?'✦ Astral · ':''}{c.heroes[e.species].name}<Meter value={e.hp} max={e.max}/>{e.hp} / {e.max} HP</div>}
      </div>
      <div className="ornament">{s.rest?'Acampamento · '+s.rest+' s':s.last}</div>
    </section>
    {s.level===c.zones[s.zone].max&&s.level<b.levelCap&&<div className="line panel wrap">
      <div><b>Limite de nível da zona</b><small>Viaje para continuar ganhando XP e aproveitar o bônus do Templo.</small></div>
      <button onClick={()=>go('Mapas')}>Ver mapas</button>
    </div>}
    {s.level>=b.progression.fatigueLevel&&s.level<b.levelCap&&<div className="panel">
      <b>XP diário · {today} abates · Próximo abate com XP rende {nextXP}% da base</b>
      <small>Ganho integral até {b.progression.fullKills} abates. Nos {b.progression.taperKills} seguintes, o ganho cai aos poucos até {b.progression.tail*100}%. Reinicia às 00h UTC. Ouro e capturas continuam iguais.</small>
    </div>}
    {s.templeUntil>Date.now()&&s.level<b.levelCap&&<b>Templo · +{b.temple.bonus*100}% de XP até {new Date(s.templeUntil).toLocaleString('pt-BR')}</b>}
    <div className="line panel wrap"><div>{c.potions[s.potion]} × {s.potions[s.potion]}
      <small>Auto · {s.threshold?s.threshold+'%':'Desligada'} · Recarga {s.cooldown}s</small>
      {c.orbs[s.orb]} × {s.orbs[s.orb]}</div><button onClick={()=>go('Alquimia')}>Reabastecer</button></div>
    <div className="panel stack"><Details d={hero.data}/><div className="line wrap">{hero.stats.map((v,i)=><b key={i}>{c.stats[i]} {v}</b>)}</div></div>
  </div>
}
export function Maps({live:{game:{state:s},send}}:View){
  return <div className="collection">{[...c.zones].sort((a,b)=>a.min-b.min).map(z=>
    <section key={z.id} className="panel stack"><h3>{z.name}</h3><b>Nv. {z.min}–{z.max} · {s.zoneKills[z.id]??0} abates</b>
      <div>{z.spawnTable.map(({hero})=><small key={hero} style={{color:c.rarityColors[c.heroes[hero].rarity]}}>{c.heroes[hero].name}</small>)}</div>
      <button disabled={!!s.rest||s.zone===z.id||s.level<z.min} onClick={()=>send('map',{zone:z.id})}>{s.zone===z.id?'Zona atual':s.level<z.min?'Bloqueada':'Viajar'}</button>
    </section>)}</div>
}
export function Shop({live:{game:g,send}}:View){
  const s=g.state
  const auto=(changes:object)=>send('auto',{potion:s.potion,orb:s.orb,threshold:s.threshold,...changes})
  return <div className="stack">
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
export function Box({live:{game:g,send}}:View){
  const team=g.heroes.filter(h=>h.position!==null).map(h=>h.id)
  const update=(ids:number[])=>send('team',{ids})
  const [query,search]=useState('')
  const [order,sort]=useState('team')
  const results=g.heroes.filter(h=>h.data.name.toLowerCase().includes(query.trim().toLowerCase()))
  if(order==='score')results.sort((a,b)=>b.data.score-a.data.score)
  if(order==='latest')results.sort((a,b)=>b.id-a.id)
  return <div className="stack"><h3>{g.heroes.length} / {g.capacity} heróis</h3>
    <div className="line"><input type="search" placeholder="Buscar herói" aria-label="Buscar herói" value={query} onChange={e=>search(e.target.value)}/>
      <select aria-label="Ordenar Box" value={order} onChange={e=>sort(e.target.value)}>
        <option value="team">Equipe primeiro</option><option value="score">Maior nota</option><option value="latest">Mais recentes</option>
      </select>
    </div>
    <div className="collection">{results.map(({id,version,data,position,locked,listed,hp})=>{
      const rest=team.filter(n=>n!==id)
      return <div key={id} className="panel stack">
        <small>#{id} · {listed?'Em leilão':position===null?'Reserva':'Posição '+(position+1)} · {hp} HP</small>
        <Details d={data}/>
        {!listed&&<div className="row wrap">
          <button disabled={position===null?team.length>=6:team.length===1} onClick={()=>update(position===null?[...team,id]:rest)}>{position===null?'Ativar':'Reservar'}</button>
          {position!==null&&position>0&&<button onClick={()=>update([id,...rest])}>Frente</button>}
          {data.species>=0&&<button onClick={()=>send('lock',{id,version,locked:!locked})}>{locked?'Desbloquear':'Proteger'}</button>}
          {!locked&&position===null&&<button onClick={()=>confirm('Libertar definitivamente '+data.name+' #'+id+'?')&&send('release',{id,version})}>Libertar</button>}
        </div>}
      </div>
    })}</div></div>
}
export function Temple({live:{game:g,send}}:View){
  const [ids,set]=useState<number[]>([])
  const t=b.temple,eligible=g.heroes.filter(h=>!h.listed&&!h.locked&&h.position===null&&h.data.score>=t.minScore)
  if(g.state.level===b.levelCap)return <section className="panel"><h2>Templo dos Titãs</h2><p>Nível máximo atingido. O ritual de XP está encerrado.</p></section>
  return <section className="panel stack"><h2>Templo dos Titãs</h2>
    <p>Sacrifique {t.count} reservas desbloqueadas com nota ≥ {t.minScore.toFixed(2)} por +{t.bonus*100}% de XP durante {t.hours}h. Limite de {t.maxHours}h.</p>
    {g.state.level===c.zones[g.state.zone].max&&<b>Você atingiu o teto desta zona. Viaje antes de iniciar o ritual.</b>}
    <small>O tempo do ritual continua correndo offline. O servidor credita as últimas {g.vip?b.offlineHours.vip:b.offlineHours.free} horas da ausência.</small>
    {g.state.templeUntil>Date.now()&&<b>Ativo até {new Date(g.state.templeUntil).toLocaleString('pt-BR')}</b>}
    {eligible.map(({id,data:d})=><button key={id} aria-pressed={ids.includes(id)} onClick={()=>set(ids.includes(id)?ids.filter(n=>n!==id):[...ids,id])}>
      #{id} {d.name} · {d.shiny?'Astral · ':''}P{d.p} · {d.score.toFixed(2)}</button>)}
    <button className="primary" disabled={ids.length!==t.count||g.wallet.gold<t.fee} onClick={()=>{
      if(confirm('Consumir permanentemente os heróis selecionados e '+t.fee+' ouro?')){send('sacrifice',{ids});set([])}
    }}>Sacrificar {ids.length}/{t.count} · {t.fee} ouro</button>
  </section>
}
