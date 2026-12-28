import {Legacy} from './Legacy'
import {SpriteGallery} from './SpriteGallery'
import {Dex} from './src/features/map-canvas/Collection'
import {Blessing} from './src/features/map-canvas'
import {createRoot} from 'react-dom/client'
import {useRealm} from './store'
import {Admin} from './Admin'
import {LogOut,Coins,Gem,CircleDollarSign,Crown,Clock} from 'lucide-react'
import {b,c,fmt,useSession,type Live,type Summary} from './session'
import {Modal,Meter} from './ui'
import {Combat,Maps,Box,Shop,Temple,Avatar,type Page} from './Adventure'
import Create from './Create'
import {Market,Pass,Wallet,VIP} from './Economy'
import {Glyph} from './Glyph'
import './style.css'
import './realm.css'
import './phase.css'
import './src/features/map-canvas/map.css'

const pages={Combate:Combat,Mapas:Maps,Box,'Azeroth Dex':Dex,Alquimia:Shop,Templo:Temple,Legado:Legacy,Mercado:Market,Passe:Pass,Carteira:Wallet,VIP}
const title=(page:Page)=>page==='Box'?'Hero Box':page==='Templo'?'Templo dos Titãs':page
const icons=['crossed-swords','compass','castle-emblem','compass','droplet','rune-stone','angel-wings','gavel','trophy','gold-bar','sun-symbol']
function Game({live:t}:{live:Live}){
  const {page,go}=useRealm()
  const Panel=pages[page],w=t.game.wallet,h=t.hero,s=t.game.state,team=t.game.heroes.filter(v=>v.position!==null)
  return <div className="game">
    <Blessing live={t}/>
    <header><div className="line">
      <div className="wordmark"><Glyph name="dragon"/>{c.title}</div>
      <div className="row wallet">
        <span title="Ouro"><Coins/>{fmt(w.gold)}</span><span title="Gemas de Azerita"><Gem/>{fmt(w.gems)}</span>
        <span title={'Créditos RMT · '+(w.escrow/b.economy.unitsPerCredit).toFixed(2)+' em reserva'}><CircleDollarSign/>{(w.credits/b.economy.unitsPerCredit).toFixed(2)}</span>
        <span title="Limite de progresso offline"><Clock/>{t.game.vip?'VIP '+b.offlineHours.vip:b.offlineHours.free}h</span>
        <button className="icon" title="Sair da conta" aria-label="Sair da conta" onClick={t.logout}><LogOut/></button>
      </div>
    </div></header>
    <div className="layout">
      <aside>
        <div className="line"><h3><Crown size={21}/> Warband</h3><small>{team.length} / {b.teamLimit}</small></div>
        <div className="heroes">{team.map(v=>
          <button key={v.id} aria-pressed={v.id===h.id} onClick={()=>{t.select(v.id)}}>
            <Avatar species={v.data.species} shiny={v.data.shiny}/><div><strong>{v.data.name}</strong>
              <small>P{v.data.p} · {v.data.score.toFixed(2)} · {v.hp} HP</small><Meter value={v.hp} max={v.stats[0]} color="green"/></div>
          </button>)}
        </div>
        {t.game.admin&&<a href="/admin" className="link">Administração</a>}
        <nav>{(Object.keys(pages) as Page[]).map((name,i)=>{
          return <button key={name} aria-current={page===name?'page':undefined} onClick={()=>{go(name);window.scrollTo(0,0)}}><Glyph name={icons[i]}/>{title(name)}</button>
        })}</nav>
      </aside>
      <main>
        <div className="line page"><div><span className="eyebrow">{c.zones[s.zone].name} · Nv. {s.level}</span><h1>{title(page)}</h1></div>
          <small className={t.online?'connected':''}>{t.online?'● Online':'Reconectando…'}</small>
        </div>
        {(t.game.events.xp>1||t.game.events.drops>1)&&<p className="ornament">Evento · XP ×{t.game.events.xp} · Drop ×{t.game.events.drops}</p>}
        <fieldset disabled={!t.online||t.busy}><Panel live={t} go={go}/></fieldset>
      </main>
    </div>
    <footer title={t.game.nextXp?fmt(s.xp)+' / '+fmt(t.game.nextXp)+' XP':'Nível máximo'}><Meter value={t.game.nextXp?s.xp:1} max={t.game.nextXp||1} color="xp"/></footer>
  </div>
}

function Recap({data,close}:{data:Summary,close:()=>void}){
  const n=data.seconds
  return <Modal title="Progresso offline" close={close}>
    {data.released>0&&<p>{fmt(data.released)} duplicatas liberadas automaticamente</p>}
      <p>Ausência de {fmt(data.elapsed)} s · {Math.floor(n/3600)}h {Math.floor(n/60)%60}min {n%60}s de progresso · Limite de {data.cap/3600}h</p>
    <div className="stack"><h3>+{fmt(data.gold-data.upkeep)} ouro · {fmt(data.drops)} capturas</h3>
      {data.upkeep>0&&<p>Ouro bruto de caça · {fmt(data.gold)}. Manutenção de expedição · −{fmt(data.upkeep)}.</p>}
      <p>{data.kills} abates · +{data.gainedXP} XP · {data.wipes} recuos</p>
      <p>{data.potions} poções e {data.attempts} orbes consumidos</p>
      {n===data.cap&&data.cap===b.offlineHours.free*3600&&<button className="link" onClick={()=>{useRealm.getState().go('VIP');close()}}>Limite atingido · Conheça o VIP de {b.offlineHours.vip}h</button>}
      <button className="primary" onClick={close}>Continuar aventura</button></div>
  </Modal>
}

function App(){
  const t=useSession()
  return <>
    {t.token&&!t.game?<main className="waiting"><h2>Conectando à Warband…</h2><button onClick={t.logout}>Voltar</button></main>:
      t.game&&location.pathname.replace(/\/$/,'')==='/admin'?<Admin session={t}/>:
      !t.hero?<Create session={t}/>:<Game live={t as Live}/>}
    {t.summary&&t.game&&location.pathname==='/'&&<Recap data={t.summary} close={()=>t.setSummary(undefined)}/>}
    {t.notice&&<button className="toast" role="status" onClick={()=>t.setNotice('')}>{t.notice}</button>}
  </>
}
document.title=c.title
createRoot(document.getElementById('root')!).render(location.search==='?sprites'?<SpriteGallery/>:<App/>)
