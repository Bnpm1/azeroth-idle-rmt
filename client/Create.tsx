import {useState} from 'react'
import {c,type Session} from './session'
import {Glyph} from './Glyph'

export default function Create({session:t}:{session:Session}){
  const [signup,toggle]=useState(false)
  return <main className="gateway"><form className="panel stack" onSubmit={e=>{
    e.preventDefault()
    const f=new FormData(e.currentTarget)
    t.authenticate(signup?'register':'login',String(f.get('email')),String(f.get('password')))
  }}>
    <div className="wordmark"><Glyph name="dragon"/>{c.title}</div>
    <span className="eyebrow">Crônicas da caçada</span>
    <h2>{signup?'Criar conta':'Entrar no reino'}</h2>
    <p>{signup?'Comece com o '+c.starter+'.':'Explore 23 regiões e reúna 92 heróis.'}</p>
    <label>E-mail<input required type="email" name="email" autoComplete="username"/></label>
    <label>Senha<input required minLength={8} type="password" name="password" autoComplete={signup?'new-password':'current-password'}/></label>
    <button disabled={t.busy} className="primary">{signup?'Iniciar caçada':'Entrar'}</button>
    <button type="button" onClick={()=>toggle(!signup)}>{signup?'Já tenho conta':'Criar conta'}</button>
  </form></main>
}
