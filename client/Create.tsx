import {useState} from 'react'
import {Sprite} from './src/features/map-canvas/sprites'
import {b,c,type Session} from './session'
import {Glyph} from './Glyph'

export default function Create({session:t}:{session:Session}){
  const [signup,toggle]=useState(false)
  return <main className="gateway"><form className="panel stack" onSubmit={e=>{
    e.preventDefault()
    const f=new FormData(e.currentTarget)
    t.authenticate(signup?'register':'login',String(f.get('email')),String(f.get('password')),signup?Number(f.get('starterId')):undefined)
  }}>
    <div className="wordmark"><Glyph name="dragon"/>{c.title}</div>
    <span className="eyebrow">Crônicas da caçada</span>
    <h2>{signup?'Criar conta':'Entrar no reino'}</h2>
    <p>{signup?'Comece com um herói e capture outros para formar uma equipe de até '+b.teamLimit+'.':'Explore 23 regiões e reúna 92 heróis.'}</p>
    <label>E-mail<input required type="email" name="email" autoComplete="username"/></label>
    <label>Senha<input required minLength={8} type="password" name="password" autoComplete={signup?'new-password':'current-password'}/></label>
    {signup&&<fieldset className="starters">
      <legend>Escolha seu primeiro herói</legend>
      {c.starterChoices.map(id=><label key={id}>
        <input type="radio" name="starterId" value={id} required/>
        <Sprite id={id} shiny={false}/>
        <span>{c.heroes[id].name}</span>
      </label>)}
      <small style={{gridColumn:"1/-1",textAlign:"center"}}>Raros · P{b.starterScore.p} · Nota de {(b.starterScore.min/100).toFixed(2).replace(".",",")} a {(b.starterScore.max/100).toFixed(2).replace(".",",")} · Atributos sorteados</small>
    </fieldset>}
    <button disabled={t.busy} className="primary">{signup?'Iniciar caçada':'Entrar'}</button>
    <button type="button" onClick={()=>toggle(!signup)}>{signup?'Já tenho conta':'Criar conta'}</button>
  </form></main>
}
