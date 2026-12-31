import {GateClasp} from './design/Heraldry'
import {useSwipe} from './swipe'
import {FieldGuide} from './FieldGuide'
import {Regalia} from './Regalia'
import {Showpiece} from './Showpiece'
import {useEffect,useRef,useState} from 'react'
import {c,type Session} from './session'
import {Glyph} from './Glyph'
import {Avatar} from './ui'
import {mount} from './render/core'
import {landscape} from './render/scene'

import {chapters} from './render/chapters'
export {chapters}
function RuneGate(){
  const marks=['M-3 9L0 3 3 9 0 14Z','M-4 4L0 8 4 4 M0 8V14 M-3 8L0 11 3 8','M-3 13V5L3 11V3','M0 14V4L-4 8H4']
  return <svg className="runeGate" viewBox="0 0 200 200" fill="none" stroke="currentColor">
    <circle cx="100" cy="100" r="99"/><circle cx="100" cy="100" r="84"/>
    <circle cx="100" cy="100" r="81" strokeDasharray="13 3 2 3" strokeWidth="2"/>
    {Array.from({length:32},(_,i)=><g key={i} transform={'rotate('+i*11.25+' 100 100) translate(100 0)'}>
      <path d={marks[i%4]} stroke={i%4?'currentColor':'#ffe39c'} fill={i%4?'none':'#b47629'} />
      {i%4===0&&<path d="M-6 16L0 26 6 16M0 26V31"/>}
    </g>)}
  </svg>
}

function Vista({zone}:{zone:number}){
  const node=useRef<HTMLCanvasElement>(null)
  useEffect(()=>mount(node.current!,'Econômico',s=>{
    landscape(s,zone)
    landscape(s,zone,true)
  },true),[zone])
  return <div className="vista" aria-hidden="true"><canvas ref={node}/></div>
}

export default function Create({session:t}:{session:Session}){
  const [guide,open]=useState(false)
  const [signup,toggle]=useState(false)
  const [show,reveal]=useState(false)
  const [index,select]=useState(()=>{
    if(typeof window==='undefined')return 0
    const n=Number(localStorage.getItem('gateway.chapter'))
    return chapters[n]?n:0
  })
  useEffect(()=>{localStorage.setItem('gateway.chapter',String(index))},[index])
  const {zone,party}=chapters[index]
  const lead=c.heroes[party[1]]
  const swipe=useSwipe(step=>select((index+step+chapters.length)%chapters.length))
  return <main className={'gateway chapter'+index}>
    {!guide&&<Vista zone={zone}/>}
    {guide&&<FieldGuide initial={lead.id} close={()=>open(false)}/>}
    <section className="frontispiece" aria-label="Crônicas de Azeroth">
      <div className="mast">
        <Regalia/>
        <h1 data-title={c.title}>{c.title}</h1>
        <div className="subtitle">{c.commerce.pass}</div>
      </div>
      <div className="trio" {...swipe} key={zone} aria-hidden="true">
        <RuneGate/>
        <i className="summoning" aria-hidden="true"/>
        <i className="embers"/>
        {party.map(id=><Showpiece key={id} id={id} lead={id===lead.id}/>)}
      </div>
      <div className="chronicle" aria-live="polite">
        <div className="cycle">
          <button type="button" aria-label="Região anterior" onClick={()=>select((index+chapters.length-1)%chapters.length)}>‹</button>
          <div><h2>{lead.name}</h2>
        <div className="ornament">{c.zones[zone].name}</div>
          </div>
          <button type="button" aria-label="Próxima região" onClick={()=>select((index+1)%chapters.length)}>›</button>
        </div>
        <div className="portraits" role="group" aria-label="Escolher cena">
          {chapters.map(({party:[,id]},i)=><button type="button" key={id}
            aria-label={c.heroes[id].name} title={'Prévia · '+c.zones[chapters[i].zone].name} aria-pressed={index===i}
            onClick={()=>select(i)}><Avatar species={id} shiny={false}/></button>)}
        </div>
      </div>
    </section>
    <form className="panel stack" onSubmit={e=>{
      e.preventDefault()
      const f=new FormData(e.currentTarget)
      t.authenticate(signup?'register':'login',String(f.get('email')),String(f.get('password')))
    }}>
      <GateClasp/><div className="seal"><Glyph name="gem"/></div>
      <i className="rivets" aria-hidden="true"/>
      <div className="intro">
        <h2>{signup?'Criar conta':'Entrar no reino'}</h2>
        <p>{signup?'Comece com o '+c.starter+'.':'Monte sua equipe de seis e avance mesmo offline.'}</p>
      </div>
      {t.notice&&<small role="alert">{t.notice}</small>}
      <label><Glyph name="shield"/> E-mail<input required type="email" name="email" autoComplete="username" placeholder="seu@email.com"/></label>
      <div className="passField">
        <label htmlFor="password"><Glyph name="lock"/> Senha</label>
        <input id="password" required minLength={8} type={show?'text':'password'} name="password" placeholder={signup?'Mínimo de 8 caracteres':'Sua senha'} autoComplete={signup?'new-password':'current-password'}/>
        <button type="button" aria-label={show?'Ocultar senha':'Mostrar senha'} onClick={()=>reveal(!show)}>{show?'Ocultar':'Mostrar'}</button>
      </div>
      <button disabled={t.busy} className="primary">{t.busy?'Conectando…':signup?'Iniciar caçada':'Entrar'}<Glyph name="arrow"/></button>

      <button className="switch" type="button" disabled={t.busy} onClick={()=>{toggle(!signup);reveal(false);t.setNotice('')}}>{signup?'Já tenho conta':'Criar conta'}</button>
      <button type="button" className="guideLink" aria-haspopup="dialog" onClick={()=>open(true)}>
        <Glyph name="compass"/><span>Guia de Azeroth<small>{c.zones.length} regiões · {c.heroes.length} heróis · Progresso offline</small></span><Glyph name="arrow"/>
      </button>
    </form>
  </main>
}
