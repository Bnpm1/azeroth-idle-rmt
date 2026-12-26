import {useState} from 'react'
import {ArrowRight,Dices,LogIn,ChevronLeft} from 'lucide-react'
import {c,role,type Session} from './session'
import {Glyph} from './Glyph'
import {Modal,Portrait,Champion,passive} from './ui'

export default function Create({session:t}:{session:Session}){
  const [name,setName]=useState('')
  const [race,setRace]=useState(0)
  const [cls,setCls]=useState(0)
  const [spec,setSpec]=useState(0)
  const [auth,setAuth]=useState<'register'|'login'|undefined>(location.pathname.startsWith('/admin')?'login':undefined)
  const [intent,setIntent]=useState(false)
  const faction=c.races[race].faction
  const draft={name:name.trim(),race,class:cls,spec}
  function roll(){
    const list=c.names.filter(n=>n!==name && !t.game?.heroes.some(h=>h.name===n))
    setName(list[Math.floor(Math.random()*list.length)])
  }
  const selected=c.classes[cls].specs[spec]
  return <main className="creation">
    <div className="horizon"><Champion id={race}/></div>
    <div className="painting"><Champion id={race}/></div>
    <form className="assembly" onSubmit={event=>{
        event.preventDefault()
        if(draft.name.length<2) return t.setNotice('Escolha um nome com pelo menos 2 caracteres.')
        if(t.token) t.send('create',draft)
        else {setAuth('register');setIntent(true)}
      }}>
      <div className="mast">
        <div className="wordmark"><Glyph name="dragon"/>{c.title}</div>
        <h1 className="ornament">Criar herói</h1>
        {t.hero?<button type="button" onClick={()=>t.setCreating(false)}><ChevronLeft/>Voltar à Warband</button>:
          t.token?<button type="button" onClick={t.logout}>Sair da conta</button>:
          <button type="button" onClick={()=>{setAuth('login');setIntent(false)}}><LogIn size={17}/>Entrar</button>}
      </div>
      <div className="roster">
        {c.factions.map((f,j)=><section key={j} className="clan" data-selected={faction===j}>
          <button className="banner" type="button" aria-pressed={faction===j}
            onClick={()=>{if(faction!==j)setRace(c.races.findIndex(r=>r.faction===j))}}>
            <span className="crest"><Glyph name={j?'wolf-head':'lion'}/></span>{f.name}
          </button>
          <div className="ancestry">{c.races.map((r,i)=>r.faction===j&&
            <button key={i} type="button" aria-pressed={i===race} onClick={()=>setRace(i)}>
              <Portrait id={i}/>{r.name}
            </button>)}</div>
        </section>)}
        <div className="legend" aria-live="polite">
          <h2>{c.races[race].name}</h2>
          <div>{c.classes[cls].name} · {selected.name} · {role(selected.role)}</div>
          <div className="ornament">{passive(race)}</div>
        </div>
      </div>
      <div className="choices">
        <fieldset className="vocations" aria-label="Classe">
          {c.classes.map(({name},i)=>
            <button key={i} type="button" aria-pressed={i===cls} onClick={()=>{setCls(i);setSpec(0)}}>
              <Portrait id={i} icon/>{name}
            </button>)}
        </fieldset>
        <fieldset className="paths" aria-label="Especialização">
          {c.classes[cls].specs.map((s,i)=><button key={i} type="button" aria-pressed={spec===i}
            title={role(s.role)+' · '+s.rotation.join(' → ')} onClick={()=>setSpec(i)}>
            <Glyph name={s.glyphs[2]}/>{s.name}</button>)}
        </fieldset>
        <div className="launch">
          <span className="input"><input aria-label="Nome do herói" required minLength={2} maxLength={24} placeholder="Nome do herói" value={name} onChange={e=>setName(e.target.value)}/>
            <button className="icon" type="button" aria-label="Gerar nome" title="Gerar nome" onClick={roll}><Dices size={21}/></button>
          </span>
          <button className="primary" disabled={t.busy||!!t.token&&!t.online}>Iniciar aventura <ArrowRight size={20}/></button>
        </div>
      </div>
    </form>
    {auth && <Modal title={auth==='register'?'Criar conta':'Entrar'} close={()=>!t.busy&&setAuth(undefined)}>
      <p>{auth==='register'?'Salve sua Warband para continuar em qualquer dispositivo.':'Acesse sua Warband e o progresso offline.'}</p>
      <form className="stack" onSubmit={e=>{
        e.preventDefault()
        const data=new FormData(e.currentTarget)
        t.authenticate(auth,String(data.get('email')),String(data.get('password')),auth==='register'&&intent?draft:undefined)
      }}>
        <label>E-mail<input name="email" type="email" required autoComplete="email"/></label>
        <label>Senha<input name="password" type="password" minLength={8} maxLength={72} required placeholder="Pelo menos 8 caracteres" autoComplete={auth==='register'?'new-password':'current-password'}/></label>
        {t.notice&&<p role="alert">{t.notice}</p>}
        <button className="primary" disabled={t.busy}>{t.busy?'Aguarde…':auth==='register'?'Criar conta e jogar':'Entrar'}</button>
        <button className="link" type="button" onClick={()=>{t.setNotice('');setAuth(auth==='login'?'register':'login')}}>
          {auth==='login'?'Criar nova conta':'Já tenho uma conta'}</button>
      </form>
    </Modal>}
  </main>
}
