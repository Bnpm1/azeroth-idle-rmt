import {useEffect,useRef,useState} from 'react'
import {c} from './session'
import {draw,Sprite} from './src/features/map-canvas/sprites'

const roster=[...c.starterChoices,...c.heroes.filter(h=>h.sprite&&!c.starterChoices.includes(h.id)).map(h=>h.id)]
const motions=['Sul','Oeste','Leste','Norte','Ataque']
export function SpriteGallery(){
  const [id,pick]=useState(roster[0])
  const [shiny,tint]=useState(false)
  const [paused,pause]=useState(false)
  const [step,tick]=useState(0)
  const canvas=useRef<HTMLCanvasElement>(null)
  useEffect(()=>{
    if(paused)return
    const timer=setInterval(()=>tick(i=>(i+1)%4),170)
    return ()=>clearInterval(timer)
  },[paused])
  useEffect(()=>{
    const g=canvas.current!.getContext('2d')!
    g.clearRect(0,0,960,206)
    for(const row of [0,1,2,3,4] as const){
      const x=row*192+96
      g.fillStyle='#04081077'
      g.beginPath()
      g.ellipse(x,184,46,8,0,0,7)
      g.fill()
      draw(g,id,shiny,x,194,192,step,row)
    }
  },[step,id,shiny])
  return <main className="showcase">
    <header><div><b className="eyebrow">Azeroth Idle · Galeria de animações</b>
      <h1>{c.heroes[id].name}</h1></div><a href="/">Entrar no jogo →</a></header>
    <section>
      <canvas width="960" height="206" ref={canvas} aria-label="Quatro direções e ataque"/>
      <div>{motions.map(name=><strong key={name}>{name}</strong>)}</div>
    </section>
    <div className="motion-controls">
      <button onClick={()=>pause(!paused)}>{paused?'Reproduzir':'Pausar'}</button>
      <button onClick={()=>{pause(true);tick((step+1)%4)}}>Quadro {step+1}/4 ›</button>
      <button aria-pressed={shiny} onClick={()=>tint(!shiny)}>✦ {c.variantName}</button>
      <a href={'/sprites/heroes/'+id+'.png'} download>Baixar PNG ↓</a>
    </div>
    <h3>Heróis <small>{roster.length} folhas · 20 quadros por herói</small></h3>
    <div className="roster">{roster.map(n=><button key={n} title={c.heroes[n].name}
      aria-pressed={n===id} onClick={()=>pick(n)}><Sprite id={n} shiny={false}/></button>)}</div>
  </main>
}
