import {distinction} from '../shared/discoveries'
import {credits,shortAmount} from './amount'
import {Panorama} from './Insignia'
import {Mixer} from './render/sound'
import {Regalia} from "./Regalia"
import {FieldGuide} from './FieldGuide'
import {owned} from './collection'
import {useEffect,useState} from 'react'
import {createRoot} from 'react-dom/client'
import {useRealm} from './store'
import {Admin} from './Admin'
import {LogOut,Coins,Gem,CircleDollarSign,Crown,Clock} from './Glyph'
import {b,c,fmt,useSession,type Live,type Summary} from './session'
import {Modal,Meter,rarityInk} from './ui'
import {Combat,Maps,Box,Shop,Temple,Details,Avatar,type Page} from './Adventure'
import Create from './Create'
import {Market,Pass,Wallet,VIP} from './Economy'
import {Glyph} from './Glyph'
import './style.css'
import './phase.css'
import './gateway.css'
import './realm.css'
import './menus.css'
import './ornaments.css'
import './court.css'
import './design/index.css'

const pages={Combate:Combat,Mapas:Maps,Box,Alquimia:Shop,Templo:Temple,Mercado:Market,Passe:Pass,Carteira:Wallet,VIP}
const groups:{title:string,pages:Page[]}[]=[
  {title:'Aventura',pages:['Combate','Mapas']},
  {title:'Coleção',pages:['Box','Templo','Alquimia']},
  {title:'Comércio',pages:['Mercado','Carteira']},
  {title:'Temporada',pages:['Passe','VIP']}
]
const icons=['crossed-swords','compass','castle-emblem','droplet','rune-stone','gavel','trophy','gold-bar','sun-symbol']
function Game({live:t}:{live:Live}){
  const {page,go}=useRealm()
  const [balances,showBalances]=useState(false)
  const [inspect,open]=useState(false)
  const [expanded,toggle]=useState(false)
  const Panel=pages[page],w=t.game.wallet,h=t.hero,s=t.game.state,team=t.game.heroes.filter(v=>v.position!==null)
  const [tracking,track]=useState(false)
  useEffect(()=>{if(!useRealm.getState().focusId)window.scrollTo(0,0)},[page])
  const destinations=Object.keys(pages) as Page[]
  const route=(name:Page)=><button key={name} aria-current={page===name?'page':undefined}
    onClick={()=>{go(name);toggle(false);window.scrollTo(0,0)}}><Glyph name={icons[destinations.indexOf(name)]}/>{name}</button>
  const collection=owned(t.game.heroes)
  const encounters=c.zones[s.zone].spawnTable
  const missing=encounters.filter(entry=>!collection.has(entry.hero))
  return <div className="game" data-section={page}>
    <Mixer battle={page==="Combate"} zone={s.zone} sample={t.feed.latest} start={t.feed.receivedAt}/>
    <header><div className="line">
      <div className="wordmark"><Regalia/>{c.title}</div>
      <div className="row wallet">
        <button className="balanceSummary" aria-label="Consultar saldos completos" onClick={()=>showBalances(true)}>
          <span><em>Ouro</em><Coins/>{shortAmount(w.gold)}</span>
          <span><em>Gemas</em><Gem/>{shortAmount(w.gems)}</span>
          <span><em>Créditos</em><CircleDollarSign/>{shortAmount(w.credits/b.economy.unitsPerCredit,true)}</span>
        </button>
        <span title="Limite de progresso offline"><em>Offline</em><Clock/>{t.game.vip?'VIP '+b.offlineHours.vip:b.offlineHours.free}h</span>
        <button className="icon" title="Sair da conta" aria-label="Sair da conta" onClick={t.logout}><LogOut/></button>
      </div>
    </div></header>
    {balances&&<Modal title="Saldos completos" close={()=>showBalances(false)}>
      <dl className="balances">
        <dt>Ouro</dt><dd>{fmt(w.gold)}</dd>
        <dt>Gemas de Azerita</dt><dd>{fmt(w.gems)}</dd>
        <dt>Créditos RMT</dt><dd>{credits.format(w.credits/b.economy.unitsPerCredit)}</dd>
        <dt>Créditos em reserva</dt><dd>{credits.format(w.escrow/b.economy.unitsPerCredit)}</dd>
      </dl>
    </Modal>}
    <div className="layout">
      <aside className={page==='Combate'?'inBattle':''}>
        <div className="routes">
          <nav aria-label="Menu do jogo">
            {groups.map(({title,pages})=>
              <div className="navGroup" key={title}><small>{title}</small>
                {pages.map(route)}
              </div>)}
          </nav>
          <div className="dock">{destinations.slice(0,4).map(route)}
            <button aria-haspopup="dialog" aria-label="Menu do reino" data-secondary={destinations.indexOf(page)>=4} aria-expanded={expanded} onClick={()=>toggle(true)}><Glyph name="shield"/>Menu</button>
          </div>
          {expanded&&<Modal title="Menu do reino" close={()=>toggle(false)}>
            <div className="allRoutes">{groups.map(group=><section key={group.title}>
              <h3>{group.title}</h3>{group.pages.map(route)}
            </section>)}</div>
            <button className="teamLink" onClick={()=>{toggle(false);open(true)}}><Crown/>Equipe · {team.length}/6</button>
          </Modal>}
        </div>
        <div className="line"><h3><Crown size={21}/> Equipe</h3><small>{team.length} / 6</small></div>
        <div className="heroes">{team.map(v=>
          <button key={v.id} title={v.data.name} aria-label={v.data.name+" · "+v.hp+" HP"} aria-haspopup="dialog" aria-pressed={v.id===h.id} onClick={()=>{t.select(v.id);open(true)}}>
            <span className="portraitFrame" style={{color:c.rarityColors[v.data.rarity]}}><Avatar {...v.data}/></span><div><strong>{v.data.shiny?"✦ ":""}{v.data.name}</strong>
              <small>P{v.data.p} · {v.data.score.toFixed(2)} · {v.hp} HP</small><Meter value={v.hp} max={v.stats[0]} color="green"/></div>
          </button>)}
        </div>
        {page==='Combate'&&<button className="tracker" aria-haspopup="dialog" onClick={()=>track(true)}>
          <div className="line"><span><Glyph name="compass"/> Coleção local</span><b>{encounters.length-missing.length}/{encounters.length}</b></div>
          <Meter value={encounters.length-missing.length} max={encounters.length}/>
          <small>{missing.length?'Falta '+c.heroes[missing[0].hero].name:'Todos na Box'} · Ver guia</small>
        </button>}
        {tracking&&<FieldGuide initial={(missing[0]??encounters[0]).hero} areaId={s.zone} collection={collection} close={()=>track(false)}/>}
        {inspect&&<Modal title="Ficha do herói" close={()=>open(false)}>
          <div className="row wrap">{team.map(unit=><button key={unit.id} aria-label={unit.data.name} aria-pressed={unit.id===h.id} onClick={()=>t.select(unit.id)}><Avatar {...unit.data}/></button>)}</div>
          <Details d={h.data} zoom/>
          <div className="attributes">{h.stats.map((value,i)=><div key={i}><small>{c.stats[i]}</small><b>{fmt(value)}</b></div>)}</div>
          <button className="primary" onClick={()=>{open(false);go('Box')}}>Gerenciar equipe</button>
        </Modal>}
        {t.game.admin&&<a href="/admin" className="link">Administração</a>}

      </aside>
      <main>
        <div className="line page" data-page={page}>{page!=='Combate'&&<Panorama page={page}/>}<div className="row">{page==='Combate'?<div className="mapArt" style={{backgroundPositionY:-80*s.zone}}/>:<div className="crest"><i aria-hidden="true" className="pennant"/><Glyph name={icons[destinations.indexOf(page)]}/></div>}<div><span className="eyebrow">{page==='Combate'?page:c.zones[s.zone].name} · Nível {s.level}</span><h1>{page==='Combate'?c.zones[s.zone].name:page}</h1></div></div>
          <div className="row">
          {page==='Combate'&&<button className="travel" onClick={()=>go('Mapas')}><Glyph name="compass"/>Viajar</button>}
          <small className={t.online?'connected':''}>{t.online?'● Online':'Reconectando…'}</small></div>
        </div>
        {(t.game.events.xp>1||t.game.events.drops>1)&&<p className="ornament">Evento · XP ×{t.game.events.xp} · Drop ×{t.game.events.drops}</p>}
        <fieldset disabled={!t.online||t.busy}><Panel live={t} go={go}/></fieldset>
      </main>
    </div>
    <footer title={t.game.nextXp?fmt(s.xp)+' / '+fmt(t.game.nextXp)+' XP':'Nível máximo'}><span>Nv. {s.level} · {t.game.nextXp?fmt(s.xp)+' / '+fmt(t.game.nextXp)+' XP':'Nível máximo'}</span><Meter value={t.game.nextXp?s.xp:1} max={t.game.nextXp||1} color="xp"/></footer>
  </div>
}

function Recap({data,close}:{data:Summary,close:()=>void}){
  const n=data.seconds
  return <Modal title="Progresso offline" close={close}>
    <p>Ausência de {fmt(data.elapsed)} s · {Math.floor(n/3600)}h {Math.floor(n/60)%60}min {n%60}s de progresso · Limite de {data.cap/3600}h</p>
    <div className="stack expedition">
      <div className="treasures">
        {['Ouro','XP','Abates'].map((name,i)=><div key={name}><Glyph name={['coins','emerald','crossed-swords'][i]}/><b>{fmt([data.gold,data.gainedXP,data.kills][i])}</b><small>{name}</small></div>)}
      </div>
      <h3>{fmt(data.drops)} capturas</h3>
      {(data.highlights??[]).map((d,i)=><div key={i} className="row reward" data-treasure={!!distinction(d)}>
        <Avatar {...d}/><div><b style={{color:rarityInk[d.rarity]}}>{d.shiny?'✦ ':''}{d.name}</b>
        <small>P{d.p} · {d.purity}% · {c.natures[d.nature].name}</small></div><button onClick={()=>{useRealm.getState().go('Box',data.highlightIds?.[i]);close()}}>{d.score.toFixed(2)} ›</button>
      </div>)}
      <small>{data.potions} poções · {data.attempts} orbes · {data.wipes} recuos</small>
      <small>Reposição estimada em {fmt(data.spent)} ouro</small>
      <b>Saldo após reposição · {fmt(data.gold-data.spent)} ouro</b>
      {data.wipes>0&&<button onClick={()=>{useRealm.getState().go('Alquimia');close()}}>Revisar suprimentos</button>}
      {data.drops>0&&<button onClick={()=>{useRealm.getState().go('Box');close()}}>Ver coleção</button>}
      {n===data.cap&&data.cap===b.offlineHours.free*3600&&<button className="link" onClick={()=>{useRealm.getState().go('VIP');close()}}>Limite atingido · Conheça o VIP de {b.offlineHours.vip}h</button>}
      <button className="primary" onClick={close}>Continuar aventura</button></div>
  </Modal>
}

function App(){
  const t=useSession()
  return <>
    {t.token&&!t.game?<main className="waiting"><h2>Conectando à Equipe…</h2><button onClick={t.logout}>Voltar</button></main>:
      t.game&&location.pathname.replace(/\/$/,'')==='/admin'?<Admin session={t}/>:
      !t.hero?<Create session={t}/>:<Game live={t as Live}/>}
    {t.summary&&t.game&&location.pathname==='/'&&<Recap data={t.summary} close={()=>t.setSummary(undefined)}/>}
    {t.notice&&t.token&&<button className="toast" role="status" onClick={()=>t.setNotice('')}>{t.notice}</button>}
  </>
}
document.title=c.title
createRoot(document.getElementById('root')!).render(<App/>)
