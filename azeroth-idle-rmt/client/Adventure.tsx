import {Discoveries} from './Discoveries'
import {distinction} from '../shared/discoveries'
import {featured} from './render/feed'
import {shortAmount} from './amount'
import {large} from './render/units'
import {Relic} from './Insignia'
import {useRealm} from './store'
import {FieldGuide} from './FieldGuide'
import {Showpiece} from './Showpiece'
import {Avatar} from './ui'
export {Avatar} from './ui'
import {Sound} from './render/sound'
import {useBeat} from './render/useBeat'
import {allyLife,enemyLife,strikeAt,revealAt} from './render/timing'
import {CollectionFilters,Comparison,eligible as canOffer,matches,owned,type Filters} from './collection'
import {rarityInk,Modal,Meter} from './ui'
import {Encounter} from './render/Encounter'
import {dailyXPFactor} from '../shared/progression'
import {useEffect,useRef,useState} from 'react'
import {Glyph} from "./Glyph"
import {b,c,fmt,type Live,type Hero} from './session'
import {Arena} from './render/Arena'
import type {Mode} from './render/core'
export type Page='Combate'|'Mapas'|'Box'|'Alquimia'|'Templo'|'Mercado'|'Passe'|'Carteira'|'VIP'
export type View={live:Live,go:(page:Page,focusId?:number)=>void}
type Data=Hero['data']

export function Details({d,zoom=false}:{d:Data,zoom?:boolean}){
  const sign=c.natures[d.nature]
  return <div className="stack soulCard">
    <div className="row">{zoom&&c.heroes[d.species]?.sprite?<Showpiece key={d.species} id={d.species} astral={d.shiny}/>:<Avatar {...d}/>}<div>
      <b style={{color:rarityInk[d.rarity]}}>{d.shiny?'✦ Astral · ':''}{c.rarities[d.rarity]} · P{d.p} {c.awakening[d.p-1]}</b>
      <h3>{d.name}</h3><strong className="grade">Nota de Alma · {d.score.toFixed(2)}</strong>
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
export function Combat({live,go}:View){
  const {game:g}=live
  const [theater,enlarge]=useState(false)
  const [mode,setMode]=useState<Mode>(()=>typeof window==='undefined'?'Compacto':(localStorage.getItem('arena.mode') as Mode)||'Compacto')
  useEffect(()=>{localStorage.setItem('arena.mode',mode)},[mode])
  const today=g.state.xpDay===Math.floor(Date.now()/86400000)?g.state.dailyKills:0
  const nextXP=(100*dailyXPFactor(today+1)).toLocaleString('pt-BR',{maximumFractionDigits:2})
  const {beat,dt}=useBeat(live)
  const metrics=live.feed?.rates(performance.now())
  const s=g.state
  const target=beat&&g.heroes.find(h=>h.id===beat.target)
  const front=target&&dt<strikeAt?target:g.heroes.find(h=>h.position!==null&&h.hp)
  const hp=front?Math.min(front.stats[0],allyLife(front.hp,front===target?beat:null,dt)):0
  const stock=s.potions[s.potion]
  const minutes=metrics?.potions&&metrics.span>=10?Math.floor(stock*metrics.span/(60*metrics.potions)):null
  const ready=!!metrics&&metrics.span>=10
  const remaining=g.nextXp&&ready&&metrics.xp?Math.ceil((g.nextXp-s.xp)*60/metrics.xp):null
  const foe=beat?.enemy??s.enemy
  const life=foe?enemyLife(foe.hp,beat,dt):0
  const capture=live.feed&&featured(live.feed,performance.now())
  const loot=capture?.highlights?.[0]
  const pending=beat&&dt<(live.feed.latest?.attempts?revealAt:strikeAt)
  const estimates=[metrics?.dps,metrics?.gold,metrics?.net,metrics?.xp]
  const status=s.rest&&!pending?'Acampamento · '+s.rest+' s':life>0?'Em combate':s.last
  const battle=(expanded:boolean)=><section className="arena" data-still={mode==="Reduzido"||undefined} data-boss={foe&&large(foe.species)||undefined}>
      <div className="battleHeads">
        <div>{front?<><Avatar {...front.data}/><div><span className="unitLabel">Linha de frente</span>{front.data.name}
          <Meter value={hp} max={front.stats[0]} color="green"/><small>{hp} / {front.stats[0]} HP</small></div></>:'Em recuperação'}</div>
        <div className="versus"><Glyph name="crossed-swords"/></div>
        <div className={foe&&c.heroes[foe.species].rarity>=4?"foeMajor":""}>{foe&&(!s.rest||pending)?<><div><span className="unitLabel" style={{color:rarityInk[c.heroes[foe.species].rarity]}}>{large(foe.species)?'Chefe · ':''}{c.rarities[c.heroes[foe.species].rarity]}</span>{foe.shiny?'✦ ':''}{c.heroes[foe.species].name}
          <Meter value={life} max={foe.max} color="red"/><small>{life?life+' / '+foe.max+' HP':'Abatido'}</small></div><Avatar {...foe}/></>:'À procura…'}</div>
      </div>
      <div className="battlefield">
        <Arena live={live} mode={mode}/>
        {!expanded&&<button className="expandBattle" aria-haspopup="dialog" aria-label="Ampliar combate" onClick={()=>enlarge(true)}><span aria-hidden="true">⛶</span></button>}
        {loot&&capture&&
          <button data-treasure={!!distinction(loot)} className={'reveal'+(loot.shiny?' astralLoot':'')} style={{borderColor:rarityInk[loot.rarity]}} key={capture.beat.at} onClick={()=>go('Box',capture.highlightIds?.[0])} aria-live="polite">
            <Avatar {...loot}/><span><small>{loot.shiny?'✦ Astral':loot.p===5?'Titânico':loot.rarity===5?'Mítico':loot.score>=8.5?'Excepcional':loot.score>=b.temple.minScore?'Nota para o Templo':'Captura'} · P{loot.p}</small>
            <b style={{color:rarityInk[loot.rarity]}}>{loot.name} · {loot.score.toFixed(2)}</b></span>
          </button>}
      </div>
      <div className="ticker"><Glyph name="crossed-swords"/><strong title={status}>{status}</strong>
       <Sound/>
       <select aria-label="Efeitos de combate" value={mode} onChange={e=>setMode(e.target.value as Mode)}>
        {['Completo','Compacto','Econômico','Reduzido'].map(m=><option key={m}>{m}</option>)}
       </select>
      </div>
    </section>
  return <div className="stack hunt">
    {battle(false)}
    {theater&&<Modal title={c.zones[s.zone].name} close={()=>enlarge(false)}>
      <div className="theater">{battle(true)}
        <div className="focusStats">
          <b>{ready?fmt(metrics.dps):'…'} DPS</b>
          <span><Glyph name="droplet"/> {fmt(stock)}</span>
          <span><Glyph name="orb"/> {fmt(s.orbs[s.orb])}</span>
          <span>{ready?fmt(metrics.net):'…'} líquido/h</span>
        </div>
      </div>
    </Modal>}
    <div className="rates panel" title={'Estimativas da janela atual de combate · '+(metrics?.span??0)+'s'}>
     {['DPS','Ouro/h','Líquido/h','XP/h','Abates','Box'].map((label,i)=><div key={label}><small><Glyph name={['crossed-swords','coins','gold-bar','emerald','dragon','castle-emblem'][i]}/>{label}</small>
       <b className={i===2&&(metrics?.net??0)<0?'loss':undefined} title={i<4&&ready?fmt(estimates[i]??0):undefined}>
         {i<4?ready?shortAmount(estimates[i]??0):i===0?'Medindo…':'…':i===4?shortAmount(s.kills):g.heroes.length+'/'+g.capacity}
       </b></div>)}
    </div>

    <div className="goal line wrap" data-danger={stock===0||!!s.rest}><span><Glyph name="trophy"/> {s.rest?'Recuo · '+s.rest+' s':!stock?'Sem poções · Reabasteça':s.level===b.levelCap?'Nível máximo':s.level>=c.zones[s.zone].max?'Explore outra zona para continuar':'Rumo ao nível '+(s.level+1)+(remaining?' · ≈ '+remaining+' min':'')}</span>
      <small>{fmt(s.zoneKills[s.zone]??0)} abates na região</small></div>
    <div className="panel line wrap supplies">
      <div><Relic kind="potions" tier={s.potion}/> {c.potions[s.potion]} <b>× {s.potions[s.potion]}</b>
        <small>Auto · {s.threshold?s.threshold+'%':'Desligada'} · Recarga {s.cooldown}s</small>
        <Meter value={b.cooldown-s.cooldown} max={b.cooldown}/></div>
      <div><Relic kind="orbs" tier={s.orb}/> {c.orbs[s.orb]} <b>× {s.orbs[s.orb]}</b>
        <small>{metrics?.drops??0} capturas em {metrics?.orbs??0} tentativas · {metrics?.span??0}s</small></div>
      <Discoveries live={live} go={go}/>
      {minutes!==null&&<small>Autonomia · ≈ {minutes||'<1'} min</small>}
      <button className="primary" onClick={()=>go('Alquimia')}>Reabastecer</button>
    </div>
    {(!s.potions[s.potion]||!s.orbs[s.orb]||g.heroes.length>=g.capacity)&&<div role="alert">
      {!s.potions[s.potion]&&'Sem poções. '}{!s.orbs[s.orb]&&'Sem orbes. '}{g.heroes.length>=g.capacity&&<button className="link" onClick={()=>go('Box')}>Box cheia · Gerenciar heróis ›</button>}</div>}
    {s.level===c.zones[s.zone].max&&s.level<b.levelCap&&<div className="line panel wrap">
      <div><b>Limite de nível da zona</b><small>Viaje para continuar ganhando XP e aproveitar o bônus do Templo.</small></div>
      <button onClick={()=>go('Mapas')}>Ver mapas</button>
    </div>}
    {s.level>=b.progression.fatigueLevel&&s.level<b.levelCap&&<div className="panel">
      <b>XP diário · {today} abates · Próximo abate com XP rende {nextXP}% da base</b>
      <small>Ganho integral até {b.progression.fullKills} abates. Nos {b.progression.taperKills} seguintes, o ganho cai aos poucos até {b.progression.tail*100}%. Reinicia às 00h UTC. Ouro e capturas continuam iguais.</small>
    </div>}
    {s.templeUntil>Date.now()&&s.level<b.levelCap&&<b>Templo · +{b.temple.bonus*100}% de XP até {new Date(s.templeUntil).toLocaleString('pt-BR')}</b>}
    <details className="panel">
      <summary>Ritmo de caça · {metrics?.span??0}s de amostra</summary>
      <small>Dano total da equipe · marfim para ataque físico, azul para magia, lilás para equipe mista e dourado para crítico.</small>
      {ready?<p>{fmt(metrics.dps)} DPS · {fmt(metrics.gold)} ouro/h · {fmt(metrics.net)} líquido/h · {fmt(metrics.xp)} XP/h · {fmt(s.kills)} abates totais</p>:null}
      <p>{metrics?.kills??0} abates · {metrics?.potions??0} poções · {metrics?.orbs??0} orbes usados.</p>
      <p>{remaining===null?'Sem estimativa de nível': 'Próximo nível em cerca de '+remaining+' min no ritmo atual.'} O líquido estimado desconta o custo de reposição das poções e dos orbes usados.</p>
      {live.feed?.samples.slice(-5).reverse().map(v=><small key={v.beat.at}>{c.heroes[v.beat.enemy.species].name} · {v.beat.dealt} de dano · +{v.gold} ouro · +{v.gainedXP} XP {v.drops?' · Captura':''}</small>)}
    </details>

  </div>
}
const normalizeSearch=(s:string)=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()
const byLevel=[...c.zones].sort((a,b)=>a.min-b.min)
export function Maps({live:{game:{state:s,heroes},send}}:View){
  const collection=owned(heroes)
  const [query,search]=useState('')
  const target=useRealm(state=>state.mapTarget)
  const [zone,travel]=useState(target?.zone??s.zone)
  const [available,limit]=useState(false)
  const [species,focus]=useState(target?.species??-1)
  const [astral,toggle]=useState(false)
  const word=normalizeSearch(query.trim())
  const matches=(id:number)=>normalizeSearch(c.heroes[id].name).includes(word)
  const list=byLevel.filter(z=>!available||z.min<=s.level).filter(z=>normalizeSearch(z.name).includes(word)||z.spawnTable.some(t=>matches(t.hero)))
  const z=list.find(z=>z.id===zone)??list[0]
  const selectedZone=useRef<HTMLButtonElement>(null)
  useEffect(()=>{
    const el=selectedZone.current
    if(!el)return
    const parent=el.parentElement!
    parent.scrollTop=el.offsetTop-parent.offsetTop
    parent.scrollLeft=el.offsetLeft-parent.offsetLeft
  },[word,z?.id])
  const table=z?.spawnTable??[]
  const total=table.reduce((n,t)=>n+t.weight,0)
  const chosen=table.find(t=>t.hero===species)??[...table].reverse().find(t=>matches(t.hero))??table.at(-1)
  const hero=chosen&&c.heroes[chosen.hero]
  return <div className="stack voyage">
    <div className="line wrap mapTools"><b>{collection.size} / {c.heroes.length} espécies</b>
      <button aria-pressed={available} onClick={()=>limit(!available)}>Só acessíveis</button>
      <button onClick={()=>{search('');travel(s.zone);focus(-1)}}>Zona atual</button></div>
    <input type="search" placeholder="Buscar zona ou herói" aria-label="Buscar zona ou herói" value={query} onChange={e=>{search(e.target.value);focus(-1)}}/>
    {z&&chosen&&hero?<div className="atlas">
      <div className="destinations" aria-label="Zonas de caça">
        {list.map(region=><button key={region.id} ref={z.id===region.id?selectedZone:null} aria-pressed={z.id===region.id} onClick={()=>{travel(region.id);focus(-1)}}>
          <div className="mapArt" style={{backgroundPositionY:-80*region.id}}/>
          <div>{region.name}<small>{region.id===s.zone?'Aqui · ':s.level<region.min?'Bloqueada · ':''}Nv. {region.min}–{region.max}</small>
            <small>{region.spawnTable.filter(t=>collection.has(t.hero)).length}/{region.spawnTable.length} na Box</small>
            <Meter value={region.spawnTable.filter(t=>collection.has(t.hero)).length} max={region.spawnTable.length}/></div>
        </button>)}
      </div>
      <section className="panel stack atlasPage">
        <div className="line wrap">
          <div><h2>{z.name}</h2><small>Nv. {z.min}–{z.max} · {fmt(s.zoneKills[z.id]??0)} abates</small></div>
          <button className="primary" disabled={!!s.rest||s.zone===z.id||s.level<z.min} onClick={()=>send('map',{zone:z.id})}>
            {s.zone===z.id?'Zona atual':s.level<z.min?'Requer nível '+z.min:s.rest?'Em recuperação':'Viajar'}
          </button>
        </div>
        <div className="line wrap"><small>Na coleção · {table.filter(t=>collection.has(t.hero)).length}/{table.length} espécies</small>
          <small><Glyph name="droplet"/> {c.potions[b.potions.findIndex(v=>z.min<=v.max)]}</small></div>
        <Meter value={table.filter(t=>collection.has(t.hero)).length} max={table.length}/>
        <div className="survey"><Glyph name="compass"/>{table.every(t=>collection.has(t.hero))?'Coleção regional completa':table.filter(t=>!collection.has(t.hero)).length+' por descobrir'} · {s.level<z.min?'Faltam '+(z.min-s.level)+' níveis':s.level>=z.max?'Limite da zona atingido':'Acesso liberado'}</div>
        <div className="encounters" aria-label="Encontros da região">{table.map(({hero:id,weight})=>
          <button key={id} data-owned={collection.has(id)} data-boss={large(id)} aria-pressed={id===hero.id} onClick={()=>focus(id)}>
            <Avatar species={id} shiny={false}/>
            <span>{collection.has(id)?"✓ ":""}{c.heroes[id].name}<small>{large(id)?'Chefe · ':''}{(weight/total).toLocaleString('pt-BR',{style:'percent',maximumSignificantDigits:3})}</small></span>
          </button>)}</div>
        <Encounter zone={z.id} id={hero.id} astral={astral}/>
        <div className="line wrap">
          <div><h3>{hero.name}</h3><b style={{color:rarityInk[hero.rarity]}}>{c.rarities[hero.rarity]}</b></div>
          <button aria-pressed={astral} onClick={()=>toggle(!astral)}><Glyph name="soul"/>Prévia astral</button>
        </div>
        <small>As porcentagens indicam a chance de encontro. A captura depende do abate, da manifestação da alma e do orbe.</small>
      </section>
    </div>:<p>Nenhuma zona ou herói encontrado.</p>}
  </div>
}
export {Shop} from './Apothecary'
export function Box({live:{game:g,send,hero}}:View){
  const [guide,open]=useState(false)
  const [release,review]=useState<{id:number,version:number}>()
  const team=g.heroes.filter(h=>h.position!==null).map(h=>h.id)
  const update=(ids:number[])=>send('team',{ids})
  const [query,search]=useState('')
  const grid=useRef<HTMLDivElement>(null)
  const [listMode,setListMode]=useState(false)
  const [columns,setColumns]=useState(4)
  const stride=listMode?76:112
  const across=listMode?1:columns
  const [scroll,setScroll]=useState(0)
  const focusId=useRealm(state=>state.focusId)
  const [selected,choose]=useState(focusId??hero.id)
  const [compact,compactMode]=useState(()=>typeof window!=='undefined'&&matchMedia('(max-width:900px)').matches)
  const [viewId,inspect]=useState<number|undefined>(focusId)
  useEffect(()=>{
    const mq=matchMedia('(max-width:900px)')
    const change=()=>{compactMode(mq.matches);inspect(undefined);review(undefined)}
    mq.addEventListener('change',change)
    return ()=>mq.removeEventListener('change',change)
  },[])
  useEffect(()=>inspect(focusId),[focusId])
  useEffect(()=>{choose(focusId??hero.id)},[hero.id,focusId])
  useEffect(()=>{
    const elem=grid.current!
    const observer=new ResizeObserver(()=>setColumns(Math.max(2,Math.floor(elem.clientWidth/104))))
    observer.observe(elem)
    return ()=>observer.disconnect()
  },[])
  const [filters,filter]=useState<Filters>({})
  const [pinned,pin]=useState<number>()
  const other=g.heroes.find(h=>h.id===pinned)
  const [order,sort]=useState(focusId?'latest':'team')
  const results=g.heroes.filter(h=>matches(h,filters)&&normalizeSearch(h.data.name).includes(normalizeSearch(query.trim())))
  if(order==='score')results.sort((a,b)=>b.data.score-a.data.score)
  if(order==='latest')results.sort((a,b)=>b.id-a.id)
  useEffect(()=>{
    if(grid.current)grid.current.scrollTop=0
    setScroll(0)
  },[query,order,columns,filters,listMode])
  useEffect(()=>{
    if(!focusId||!grid.current)return
    const index=results.findIndex(h=>h.id===focusId)
    if(index<0)return
    grid.current.scrollTop=Math.floor(index/across)*stride
  },[focusId,across,stride])
  const start=Math.min(Math.max(0,Math.ceil(results.length/across)-(listMode?8:4)),Math.max(0,Math.floor(scroll/stride)-1))*across
  const picked=results.find(v=>v.id===selected)??results[0]
  const viewed=compact?results.find(v=>v.id===viewId):picked
  return <div className="stack collectionPage" data-list={listMode}>
    <div className="line wrap"><h3>{g.heroes.length} / {g.capacity} heróis</h3>
      <button onClick={()=>open(true)} aria-haspopup="dialog"><Glyph name="compass"/>Guia de Azeroth</button>
      {guide&&<FieldGuide initial={Math.max(0,picked?.data.species??0)} collection={owned(g.heroes)} close={()=>open(false)}/>}
      <small className="rosterCounts"><span>{owned(g.heroes).size}/{c.heroes.length} espécies</span><span>✦ {g.heroes.filter(h=>h.data.shiny).length} astrais</span><span>{g.heroes.filter(canOffer).length} para o Templo</span></small>
    </div>
    <div className="line boxSearch"><input type="search" placeholder="Buscar herói" aria-label="Buscar herói" value={query} onChange={e=>search(e.target.value)}/>
      <select aria-label="Ordenar Box" value={order} onChange={e=>sort(e.target.value)}>
        <option value="team">Equipe</option><option value="score">Maior nota</option><option value="latest">Mais recentes</option>
      </select>
    </div>
    <CollectionFilters value={filters} change={filter}/>
    <div className="line wrap"><small>{results.length} {results.length===1?'resultado':'resultados'}</small><button aria-pressed={listMode} onClick={()=>setListMode(!listMode)}>{listMode?'Medalhões':'Lista detalhada'}</button>{other&&<button onClick={()=>pin(undefined)}>Remover comparação · {other.data.name}</button>}</div>
    <div className="boxLayout">
    <div ref={grid} className="boxWindow" style={{maxHeight:Math.ceil(results.length/across)*stride}} aria-label="Coleção de heróis" role="region" onScroll={e=>setScroll(e.currentTarget.scrollTop)}>
      <div style={{height:Math.ceil(results.length/across)*stride}}>
       <div className="boxGrid" style={{gridTemplateColumns:'repeat('+across+',minmax(0,1fr))',paddingTop:start/across*stride}}>
        {results.slice(start,start+across*(listMode?12:7)).map(({id,data,locked,position,listed})=>
         <button key={id} data-rank={data.rarity} data-astral={data.shiny} title={data.name+' · '+c.rarities[data.rarity]} aria-pressed={picked?.id===id} aria-haspopup={compact?'dialog':undefined} style={{'--quality':rarityInk[data.rarity]} as React.CSSProperties} onClick={()=>{choose(id);if(compact)inspect(id)}}>
           <small style={{color:rarityInk[data.rarity]}}>P{data.p} {data.shiny?'✦':''} {listed?'Leilão':position!==null?'Eq. '+(position+1):locked?'Protegido':''}</small>
           <Avatar {...data}/><span>{data.name}{listMode&&<em>{c.rarities[data.rarity]} · {data.total}/124 IV · {data.purity.toFixed(1)}%</em>}</span><b>{data.score.toFixed(2)}</b>
         </button>)}
       </div>
      </div>
    </div>
    {!picked&&<p>Nenhum herói encontrado.</p>}
    {compact&&picked&&results.length<=columns*2&&<button className="rosterTip" onClick={()=>{choose(picked.id);inspect(picked.id)}} aria-haspopup="dialog">
      <Glyph name="shield"/>Ver ficha · {picked.data.name}<Glyph name="arrow"/>
    </button>}
    {(viewed?[viewed]:[]).map(({id,version,data,position,locked,listed,hp})=>{
      const rest=team.filter(n=>n!==id)
      const profile=<div key={id} className="panel stack profile">
        <small>#{id} · {listed?'Em leilão':position===null?'Reserva':'Posição '+(position+1)} · {hp} HP</small>
        <Details d={data} zoom/>
        {data.species<0&&<small>Herói inicial · Não conta entre as {c.heroes.length} espécies e não pode ser negociado.</small>}
        {other&&other.id!==id&&<Comparison a={other} b={picked!}/>}
        {other?.id===id?<small>Selecione outro herói para comparar.</small>:<button onClick={()=>{pin(id);if(compact)inspect(undefined)}}>Fixar para comparar</button>}
        {!listed&&<div className="row wrap">
          <button disabled={position===null?team.length>=6:team.length===1} onClick={()=>update(position===null?[...team,id]:rest)}>{position===null?'Ativar':'Reservar'}</button>
          {position!==null&&position>0&&<button onClick={()=>update([id,...rest])}>Frente</button>}
          {data.species>=0&&<button onClick={()=>send('lock',{id,version,locked:!locked})}>{locked?'Desbloquear':'Proteger'}</button>}
          {!locked&&position===null&&data.species>=0&&<>
            <button aria-haspopup="dialog" onClick={()=>review({id,version})}>Libertar</button>
            {release?.id===id&&<Modal title="Libertar herói?" close={()=>review(undefined)}>
              <Details d={data} zoom/>
              <p>O herói #{id} sairá da Box para sempre.</p>
              <div className="line wrap"><button onClick={()=>review(undefined)}>Cancelar</button>
                <button className="danger" disabled={release.version!==version} onClick={()=>{review(undefined);send('release',{id,version})}}>Libertar definitivamente</button></div>
            </Modal>}
          </>}
        </div>}
      </div>
      return compact?<Modal key={id} title="Ficha do herói" close={()=>{inspect(undefined);review(undefined)}}>{profile}</Modal>:profile
    })}</div></div>
}
export function Temple({live:{game:g,send},go}:View){
  const [ids,set]=useState<number[]>([])
  const [review,setReview]=useState(false)
  const [page,show]=useState(0)
  const [term,search]=useState('')
  const t=b.temple,eligible=g.heroes.filter(canOffer)
  const offerings=eligible.filter(h=>ids.includes(h.id))
  const filtered=eligible.filter(h=>normalizeSearch(h.data.name).includes(normalizeSearch(term.trim())))
  const pages=Math.max(1,Math.ceil(filtered.length/12)),current=Math.min(page,pages-1)
  const ready=offerings.length===t.count&&g.wallet.gold>=t.fee
  const until=g.state.templeUntil
  const prior=useRef(until)
  const [lit,light]=useState(false)
  useEffect(()=>{
    if(until<=prior.current)return
    prior.current=until
    light(true)
    set([])
    const timer=setTimeout(()=>light(false),1800)
    return ()=>clearTimeout(timer)
  },[until])
  const now=Date.now(),next=Math.max(now,until)+t.hours*3600000
  const over=next>now+t.maxHours*3600000
  if(g.state.level===b.levelCap)return <section className="panel"><h2>Templo dos Titãs</h2><p>Nível máximo atingido. O ritual de XP está encerrado.</p></section>
  return <section className="panel stack sanctuary"><div className="rite"><div className="stack"><h2>Templo dos Titãs</h2>
    <div className="ritualInfo"><b>+{t.bonus*100}% XP</b><b>{t.hours}h de bênção</b><b>{fmt(t.fee)} ouro</b></div>
    <p>O ritual consome permanentemente {t.count} reservas desbloqueadas com nota ≥ {t.minScore.toFixed(2)}. Acumule até {t.maxHours}h de bênção.</p>
    {g.state.level===c.zones[g.state.zone].max&&<b>Você atingiu o teto desta zona. Viaje antes de iniciar o ritual.</b>}
    <details className="asideNote"><summary>Bênção durante a ausência</summary>
      <small>O tempo continua correndo offline. Contam as últimas {g.vip?b.offlineHours.vip:b.offlineHours.free} horas da ausência.</small></details>
    {until>now&&<div><b>Bênção · {Math.floor((until-now)/3600000)}h {Math.floor((until-now)/60000)%60}min restantes</b>
      <Meter value={until-now} max={t.maxHours*3600000} color="xp"/>
      <small>Ativa até {new Date(until).toLocaleString('pt-BR')}</small></div>}
    </div><div className="shrine"><div className={lit?'altar lit':'altar'} aria-label="Reservas selecionadas">
      <svg className="conduits" aria-hidden="true" viewBox="0 0 248 248">
        {Array.from({length:t.count},(_,i)=><path key={i} data-powered={lit||offerings.some(h=>h.id===ids[i])}
          transform={'rotate('+360*i/t.count+' 124 124)'} d="M124 55v12l-5 5 5 6 5-6-5-5m0 11v8"/>)}
      </svg>
      <i className="ritualArc" style={{'--arc':(lit?360:offerings.length/t.count*360)+'deg'} as React.CSSProperties}/>
      <b aria-live="polite">{lit?'✦':offerings.length+' / '+t.count}</b>
      {Array.from({length:t.count},(_,i)=>{
        const selected=eligible.find(e=>e.id===ids[i])
        const a=i*2*Math.PI/t.count
        return <span data-lit={!!selected||lit} key={i} style={{left:100+Math.round(95*Math.sin(a)),top:100-Math.round(95*Math.cos(a))}}>
          {selected?<Avatar {...selected.data}/>:i+1}
        </span>
      })}
    </div>
    </div></div>{lit&&<strong role="status">Ritual concluído · +{t.bonus*100}% XP</strong>}
    <small>{over?'Aguarde até haver espaço para o bônus completo.':'Após o ritual · até '+new Date(next).toLocaleString('pt-BR')}</small>
    <div className="line wrap">
      <b>{eligible.length} reservas elegíveis</b>
      {ids.length>0&&<button onClick={()=>set([])}>Limpar seleção</button>}
    </div>
    {eligible.length<t.count&&<div className="offeringGuide">
      <small>Faltam {t.count-eligible.length} reservas. Heróis da equipe, protegidos ou anunciados ficam fora do ritual.</small>
      <div className="row wrap"><button onClick={()=>go('Box')}>Rever a Box</button>
        <button onClick={useRealm.getState().findOfferings}><Glyph name="gavel"/> Buscar nota ≥ {t.minScore.toFixed(2)}</button></div>
    </div>}
    {eligible.length>0&&<input aria-label="Filtrar reservas" type="search" placeholder="Filtrar reservas" value={term} onChange={e=>{search(e.target.value);show(0)}}/>}
    <div className="offerings">{filtered.slice(12*current,12*current+12).map(({id,data:d})=><button key={id} disabled={ids.length>=t.count&&!ids.includes(id)} aria-pressed={ids.includes(id)} onClick={()=>set(ids.includes(id)?ids.filter(n=>n!==id):[...ids,id])}>
      <Avatar {...d}/><span><b style={{color:rarityInk[d.rarity]}}>{d.name}</b><small>#{id} · {d.shiny?'Astral · ':''}P{d.p} · {d.score.toFixed(2)}</small></span></button>)}</div>
    {pages>1&&<div className="line"><button disabled={!current} onClick={()=>show(current-1)}>Anterior</button><small>{current+1} / {pages}</small><button disabled={current+1===pages} onClick={()=>show(current+1)}>Próxima</button></div>}
    {g.wallet.gold<t.fee&&<small>Faltam {fmt(t.fee-g.wallet.gold)} de ouro.</small>}
    <button className="primary" disabled={over||!ready} onClick={()=>setReview(true)}>Sacrificar {offerings.length}/{t.count} · {fmt(t.fee)} ouro</button>
    {review&&<Modal title="Revisar sacrifício" close={()=>setReview(false)}>
      <p role="alert">O ritual consome os heróis abaixo permanentemente.</p>
      {offerings.some(h=>h.data.shiny||h.data.rarity>=4)&&<strong role="alert">A seleção inclui uma unidade astral, lendária ou mítica.</strong>}
      {offerings.map(h=><div className="row reward" key={h.id}><Avatar {...h.data}/><div>
        <b style={{color:rarityInk[h.data.rarity]}}>{h.data.shiny?'✦ Astral · ':''}{h.data.name}</b>
        <small>#{h.id} · {c.rarities[h.data.rarity]} · P{h.data.p}</small></div><strong>{h.data.score.toFixed(2)}</strong></div>)}
      <p>+{t.bonus*100}% de XP até {new Date(next).toLocaleString('pt-BR')}</p>
      <div className="line wrap"><button onClick={()=>setReview(false)}>Voltar</button>
        <button className="danger" disabled={over||!ready} onClick={()=>{setReview(false);send('sacrifice',{ids})}}>Consumir {t.count} heróis e {fmt(t.fee)} ouro</button></div>
    </Modal>}
  </section>
}
