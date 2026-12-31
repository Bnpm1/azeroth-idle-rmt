import {useEffect,useState} from 'react'
import type {discoveries} from '../server/discoveries'
import type {View} from './Adventure'
import {Avatar,Modal,rarityInk} from './ui'
import {c} from './session'

const calendar=new Intl.DateTimeFormat('pt-BR',{dateStyle:'short',timeStyle:'short'})
export function Discoveries({live,go}:View){
  const [open,setOpen]=useState(false)
  const [special,filter]=useState(false)
  const [pages,jump]=useState<number[]>([])
  const [result,setResult]=useState<ReturnType<typeof discoveries>|'error'>()
  const [attempt,retry]=useState(0)
  useEffect(()=>{
    if(!open)return
    const controller=new AbortController()
    const query=new URLSearchParams({special:special?'1':'0'})
    if(pages.length)query.set('before',String(pages.at(-1)))
    setResult(undefined)
    fetch('/api/discoveries?'+query,{signal:controller.signal,headers:{Authorization:'Bearer '+live.token}})
      .then(res=>{if(!res.ok)throw Error();return res.json()})
      .then(page=>{if(!controller.signal.aborted)setResult(page)})
      .catch(()=>{if(!controller.signal.aborted)setResult('error')})
    return ()=>controller.abort()
  },[open,live.token,pages,special,attempt])
  const page=result==='error'?undefined:result
  return <>
    <button onClick={()=>{jump([]);setResult(undefined);setOpen(true)}} aria-haspopup="dialog">Diário de capturas</button>
    {open&&<Modal title="Diário de capturas" close={()=>setOpen(false)}>
      <div className="chronicle stack">
        <div className="row">{['Todas','Destaques'].map((label,i)=><button key={label} aria-pressed={special===!!i}
          onClick={()=>{filter(!!i);jump([])}}>{label}</button>)}</div>
        <small>{special?'Astrais, P5, Míticos ou nota ≥ 8,50.':'Histórico da caça, incluindo heróis negociados ou sacrificados.'}</small>
        <div className="records" key={pages.length+String(special)} aria-busy={!result}>
          {result==='error'?<button onClick={()=>retry(attempt+1)}>Falha ao consultar · Tentar novamente</button>:
          !page?<p role="status">Consultando o diário…</p>:!page.entries.length?<p>Nenhuma captura {special?'em destaque ':''}até agora.</p>:
          page.entries.map(({at,hero,zone,data:d})=><article key={hero}>
            <Avatar {...d}/>
            <div><strong style={{color:rarityInk[d.rarity]}}>{d.shiny?'✦ Astral · ':''}{d.name}</strong>
              <small>{c.zones[zone]?.name} · {calendar.format(at)}</small>
              <small>P{d.p} · Pureza {d.purity}% · Nota {d.score.toFixed(2)}</small></div>
            {live.game.heroes.some(h=>h.id===hero)?<button aria-label={'Ver '+d.name+' na Box'} onClick={()=>{setOpen(false);go('Box',hero)}}>Box ›</button>:<small>Arquivo</small>}
          </article>)}
        </div>
        <div className="line"><button disabled={!pages.length} onClick={()=>jump(pages.slice(0,-1))}>Voltar</button>
          <span aria-live="polite">{pages.length+1}</span>
          <button disabled={!page?.next} onClick={()=>page?.next&&jump([...pages,page.next])}>Mais antigas</button></div>
      </div>
    </Modal>}
  </>
}
