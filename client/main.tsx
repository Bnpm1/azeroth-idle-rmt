import {createRoot} from 'react-dom/client'
import {useState} from 'react'
import {Plus,LogOut,Coins,Gem,CircleDollarSign,Crown,Clock} from 'lucide-react'
import {b,c,fmt,role,useSession,type Live,type Summary} from './session'
import {Portrait,Modal,Meter} from './ui'
import {Combat,Maps,Instances,Talents,Jobs,type Page} from './Adventure'
import {Inventory} from './Inventory'
import Create from './Create'
import {Market,Pass,Wallet} from './Economy'
import {Glyph} from './Glyph'
import './style.css'
import './realm.css'

const pages={Combate:Combat,Mapas:Maps,'Instâncias':Instances,'Inventário':Inventory,Talentos:Talents,'Profissões':Jobs,Mercado:Market,Passe:Pass,Carteira:Wallet}
const icons=['crossed-swords','compass','castle-emblem','vest','rune-stone','anvil','gavel','trophy','gold-bar']
function Game({live:t}:{live:Live}){
  const [page,go]=useState<Page>(()=>new URLSearchParams(location.search).has('checkout')?'Carteira':'Combate')
  const Panel=pages[page],w=t.game.wallet,h=t.hero
  return <div className="game" data-faction={c.races[h.race].faction}>
    <header><div className="line">
      <div className="wordmark"><Glyph name="dragon"/>{c.title}</div>
      <div className="row wallet">
        <span title="Ouro"><Coins/>{fmt(w.gold)}</span><span title="Gemas"><Gem/>{fmt(w.gems)}</span>
        <span title={'Créditos · '+(w.escrow/b.economy.unitsPerCredit).toFixed(2)+' em reserva'}><CircleDollarSign/>{(w.credits/b.economy.unitsPerCredit).toFixed(2)}</span>
        <span title="Limite de progresso offline"><Clock/>{t.game.vip?'VIP '+b.offlineHours.vip:b.offlineHours.free}h</span>
        <button className="icon" title="Sair da conta" aria-label="Sair da conta" onClick={t.logout}><LogOut/></button>
      </div>
    </div></header>
    <div className="layout">
      <aside>
        <div className="line"><h3><Crown size={21}/> Warband</h3><small>{t.game.heroes.length} / {t.game.capacity}</small></div>
        <div className="heroes">{t.game.heroes.map(v=>
          <button key={v.id} aria-pressed={v.id===h.id} onClick={()=>{t.select(v.id);t.setReport('')}}>
            <Portrait id={v.race}/><div><strong>{v.name} · {v.state.level}</strong>
              <small>{c.classes[v.class].name} · {role(v.spec.role)}</small><Meter value={v.state.hp} max={v.hp} color="green"/></div>
          </button>)}
          {t.game.heroes.length<t.game.capacity&&<button onClick={()=>t.setCreating(true)}><Plus size={17}/>Novo herói</button>}
        </div>
        <nav>{(Object.keys(pages) as Page[]).map((name,i)=>{
          return <button key={name} aria-current={page===name?'page':undefined} onClick={()=>{go(name);t.setReport('')}}><Glyph name={icons[i]}/>{name}</button>
        })}</nav>
      </aside>
      <main>
        <div className="line page"><div><span className="eyebrow">{h.name} · {h.spec.name}</span><h1>{page}</h1></div>
          <small className={t.online?'connected':''}>{t.online?'● Online':'Reconectando…'}</small>
        </div>
        {t.report&&<div className="line panel" role="status">{t.report}<button onClick={()=>t.setReport('')}>Fechar</button></div>}
        <fieldset disabled={!t.online||t.busy}><Panel key={h.id} live={t} go={go}/></fieldset>
      </main>
    </div>
  </div>
}

function Recap({data,close}:{data:Summary,close:()=>void}){
  const n=data.seconds
  return <Modal title="Progresso offline" close={close}>
    <p>{Math.floor(n/3600)}h {Math.floor(n/60)%60}min {n%60}s de progresso · Limite de {data.cap/3600}h</p>
    <div className="stack"><h3>+{fmt(data.gold)} ouro · {fmt(data.drops)} itens</h3>
      {data.changes.map(v=><div className="panel" key={v.id}>
        <div className="line"><b>{v.name}</b><span>{fmt(v.kills)} abates</span></div>
        <small>Nv. {v.level} ({v.xp} XP) → Nv. {v.finalLevel} ({v.finalXp} XP)</small>
        <small>{[v.ore,v.herbs,v.dust,v.scrolls].map((x,i)=>x?(x>0?'+':'')+fmt(x)+' '+['minério','ervas','pó','pergaminhos'][i]:'').filter(Boolean).join(' · ')}</small>
      </div>)}
      <button className="primary" onClick={close}>Continuar aventura</button></div>
  </Modal>
}

function App(){
  const t=useSession()
  return <>
    {t.token&&!t.game?<main className="waiting"><h2>Conectando à Warband…</h2><button onClick={t.logout}>Voltar</button></main>:
      !t.hero||t.creating?<Create session={t}/>:<Game live={t as Live}/>}
    {t.summary&&t.game&&<Recap data={t.summary} close={()=>t.setSummary(undefined)}/>}
    {t.notice&&<button className="toast" role="status" onClick={()=>t.setNotice('')}>{t.notice}</button>}
  </>
}
document.title=c.title
createRoot(document.getElementById('root')!).render(<App/>)
