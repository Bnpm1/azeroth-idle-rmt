import {useEffect,useState} from 'react'
import {Coins,Gavel,ScrollText,Shield,LogOut} from './Glyph'
import {b,fmt,type Session} from './session'
import type {Economy} from '../server/economy'
import {Review} from './Economy'

type Totals={goldIssued:number,goldBurned:number,volume:number,rake:number}
const money=(v:number)=>(v*b.economy.centsPerCredit/b.economy.unitsPerCredit/100)
  .toLocaleString('pt-BR',{style:'currency',currency:'BRL'})

export function Admin({session:t}:{session:Session}){
  const [stats,set]=useState<{metrics:Totals,data:Economy}>()
  const [busy,wait]=useState(false)
  const [failed,error]=useState(false)
  const [version,reload]=useState(0)
  const token=t.token
  const allowed=t.game?.admin
  const rates=t.game!.events
  async function request(path:string,body?:object){
    const res=await fetch('/api/'+path,{method:body?'POST':'GET',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},
      body:body?JSON.stringify(body):undefined,signal:AbortSignal.timeout(12000)})
    if(!res.ok)throw Error((await res.json().catch(()=>null))?.error||'Acesso indisponível')
    return res.json()
  }
  useEffect(()=>{
    if(!allowed)return
    let stopped=false,timer:number
    async function refresh(){
      try{
        const [metrics,data]=await Promise.all([request('admin/metrics'),request('economy')])
        if(!stopped){set({metrics,data});error(false)}
      }catch{if(!stopped)error(true)}
      if(!stopped)timer=window.setTimeout(refresh,5000)
    }
    refresh()
    return ()=>{stopped=true;clearTimeout(timer)}
  },[allowed,token,version])
  async function act(route:string,fields:object,message:string){
    if(busy)return false
    wait(true)
    try{
      await request('admin/'+route,{...fields,key:crypto.randomUUID()})
      t.setNotice(message)
      return true
    }catch(e){t.setNotice((e as Error).message);return false}
    finally{wait(false);reload(n=>n+1)}
  }
  const m=stats?.metrics
  return <div className="game administration"><main className="stack max-w-5xl mx-auto p-4 md:p-10">
    <div className="line wrap"><h1><Shield/> Administração</h1><a href="/">Voltar ao jogo</a>
      <button onClick={t.logout}><LogOut/> Sair</button></div>
    {!allowed?<p role="alert">Área exclusiva para administradores.</p>:<>
      {failed&&<p role="alert">Falha de atualização. Reconectando…</p>}
      {m&&<div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {['Ouro gerado','Ouro queimado','Volume RMT','Comissões · '+b.economy.rake*100+'%'].map((name,i)=>
          <section className="panel" key={name}><small>{name}</small><h3>{[fmt(m.goldIssued),fmt(m.goldBurned),money(m.volume),money(m.rake)][i]}</h3></section>)}
      </div>}
      <fieldset disabled={busy||failed||!t.online} className="stack">
        <div className="grid md:grid-cols-2 gap-4">
          <section className="panel stack"><h3><Coins/> Eventos globais</h3>
            {(['xp','drops'] as const).map(key=><button key={key} aria-pressed={rates[key]===2}
              onClick={()=>act('events',{xp:rates.xp,drops:rates.drops,[key]:rates[key]===2?1:2},'Evento atualizado')}>
              {key==='xp'?'XP':'Drop'} 2× · {rates[key]===2?'Desativar':'Ativar'}</button>)}
          </section>
          <form className="panel stack" onSubmit={async e=>{
            e.preventDefault()
            const form=e.currentTarget,f=new FormData(form)
            if(await act('coupon',{code:String(f.get('code')).trim(),gems:Number(f.get('gems'))},'Cupom criado'))form.reset()
          }}>
            <h3><ScrollText/> Gerar cupom</h3>
            <label>Código<input required minLength={4} maxLength={40} name="code"/></label>
            <label>Gemas<input required type="number" name="gems" min={1} max={100000}/></label>
            <button className="primary">Criar cupom</button>
          </form>
        </div>
        <section className="panel stack"><h3><Gavel/> Aprovação de saques · {stats?.data.queue.length??0}</h3>
          {stats?<Review data={stats.data} act={act}/>:<small>Carregando…</small>}
        </section>
      </fieldset>
    </>}
  </main></div>
}
