import {useCallback,useEffect,useRef,useState,type ComponentType} from 'react'
import {Coins,Gem,CircleDollarSign,Crown,LockKeyhole,RefreshCw,ShieldCheck,Check,Gavel,Clock,ArrowRight} from 'lucide-react'
import type {Economy} from '../server/economy'
import type {View} from './Adventure'
import {b,c,fmt,type Live} from './session'
import {ItemIcon,Meter,Modal,effects} from './ui'

const p=b.economy
type PanelProps={data:Economy,live:Live,act:(action:string,fields:object,message:string)=>Promise<boolean>}
const date=(ms:number)=>new Date(ms).toLocaleString('pt-BR',{dateStyle:'short',timeStyle:'short'})
const brl=(n:number)=>(n/100).toLocaleString('pt-BR',{style:'currency',currency:'BRL'})
const priceLabel=(n:number,unit:string)=>unit==='gold'?fmt(n)+' ouro':brl(n*p.centsPerCredit/p.unitsPerCredit)
const currency=(s:string)=>s==='gold'?'ouro':'centésimos de crédito'
const status={paid:'Pago',expired:'Expirado',creating:'Iniciado',open:'Aguardando pagamento',pending:'Em análise',processing:'Em processamento',rejected:'Recusado'}
const labels:Record<string,string>={reserve:'Reserva de lance',release:'Lance devolvido',purchase:'Compra',proceeds:'Venda líquida',
  premium_purchase:'Passe premium',vip_purchase:'VIP',pass_reward:'Recompensa',withdrawal_request:'Reserva para saque',
  withdrawal_rejected:'Saque devolvido',withdrawal_paid:'Saque pago',deposit:'Recarga'}
const units:Record<string,string>={credits:'centésimos de crédito',escrow:'centésimos em reserva',gold:'ouro',heldGold:'ouro reservado',gems:'gemas'}

function section(Panel:ComponentType<PanelProps>){
  return function Section({live}:View){
    const [data,setData]=useState<Economy>()
    const [error,setError]=useState('')
    const [waiting,setWaiting]=useState(false)
    const serial=useRef(0)
    const pending=useRef(false)
    const retry=useRef<{payload:string,key:string}>()
    const token=live.token
    const request=useCallback(async(payload?:object)=>{
      const response=await fetch(payload&&'action' in payload&&payload.action==='simulate'?'/api/demo/simulate':payload&&'provider' in payload?'/api/checkout':'/api/economy',{
        method:payload?'POST':'GET',body:payload?JSON.stringify(payload):undefined,
        headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},
        signal:AbortSignal.timeout(18000),cache:'no-store'
      })
      const result=await response.json()
      if(!response.ok) throw Error(result.error??'Operação recusada')
      return result
    },[token])
    const refresh=useCallback(async()=>{
      const n=++serial.current
      try{
        const next=await request()
        if(n===serial.current){setData(next);setError('')}
      }catch{if(n===serial.current)setError('Falha ao atualizar. Tente novamente.')}
    },[request])
    useEffect(()=>{
      refresh()
      const interval=setInterval(()=>{if(!document.hidden&&!pending.current) refresh()},5000)
      return ()=>{clearInterval(interval);serial.current++}
    },[refresh])
    async function act(action:string,fields:object,message:string){
      if(pending.current) return false
      const payload=JSON.stringify({action,...fields})
      if(retry.current?.payload!==payload) retry.current={payload,key:crypto.randomUUID()}
      pending.current=true
      setWaiting(true)
      try{
        const r=await request({action,...fields,key:retry.current.key})
        retry.current=undefined
        if(r.url) location.assign(r.url)
        else live.setNotice(message)
        return true
      }catch(e){
        live.setNotice(e instanceof Error?e.message:'Verifique o extrato antes de repetir.')
        return false
      }finally{
        await refresh()
        setWaiting(false)
        pending.current=false
      }
    }
    return <div className="stack economy">
      <div className="line"><small>{error||(waiting?'Processando…':data?'Atualizado em '+date(data.now):'Carregando…')}</small>
        <button className="link" disabled={waiting} onClick={()=>refresh()}><RefreshCw size={15}/>Atualizar</button></div>
      {data&&<fieldset disabled={waiting||!!error}><Panel live={live} data={data} act={act}/></fieldset>}
    </div>
  }
}

export const Market=section(function Market({data:d,act,live}){
  const [tab,setTab]=useState('Ofertas')
  const [rarity,quality]=useState(-1)
  const [slot,space]=useState(-3)
  const [job,profession]=useState(-1)
  const [search,setSearch]=useState('')
  const [unit,setUnit]=useState('gold')
  const [selected,setSelected]=useState(0)
  const [confirmation,confirm]=useState<{action:string,body:object,text:string}>()
  const items=live.game.inventory.filter(i=>!i.bound&&!i.equipped&&i.binding==='BoE'&&!d.offers.some(a=>a.item===i.id)).reverse()
  const item=items.find(i=>i.id===selected)??items[0]
  const matches=d.offers.filter(a=>(tab==='Ofertas'||a.seller===d.user||a.bidder===d.user)&&
    (rarity<0||!a.lot&&a.data.rarity===rarity)&&(slot===-3||!a.lot&&a.slot===slot)&&
    (job<0||c.classes[job].specs.some(spec=>spec.magic?a.data.stats[2]>0:a.data.stats[0]>0||a.data.stats[1]>0))&&
    (!unit||a.currency===unit)&&a.data.name.toLowerCase().includes(search.trim().toLowerCase()))
  return <div className="stack">
    <div className="panel vault"><h2><Gavel/> Casa de leilões</h2>
      <p>Ouro · {b.auctionFee*100}% ou {p.vipFee*100}% VIP · RMT · {p.rake*100}% e custódia por {p.holdHours}h</p>
      <span><LockKeyhole size={15}/> Em reserva · {(d.wallet.escrow/p.unitsPerCredit).toFixed(2)} créditos e {fmt(d.wallet.heldGold)} ouro</span>
    </div>
    <div className="switches">{['Ofertas','Meus negócios','Anunciar','Vendas'].map(t=>
      <button key={t} aria-pressed={tab===t} onClick={()=>{setTab(t);setSearch('')}}>{t}</button>)}</div>
    {tab==='Vendas'?<section className="panel stack"><h3>Histórico de vendas</h3>
      {!d.sales.length&&<p>Nenhuma venda registrada.</p>}
      {d.sales.map(s=><div className="line wrap" key={s.id}><div>{s.name||'#'+s.id}<small>{date(s.at)}</small></div>
        <span>{priceLabel(s.price,s.currency)} · Taxa {priceLabel(s.fee,s.currency)}</span></div>)}</section>:
    tab==='Anunciar'?<div className="panel stack">
      <h3>Pacote fechado de ouro</h3>
      <form className="line wrap" onSubmit={e=>{
        e.preventDefault()
        const f=new FormData(e.currentTarget),lot=Number(f.get('lot')),price=Number(f.get('price'))
        confirm({action:'lot',body:{lot,price},text:'Reservar '+lot+' ouro por '+price+' centésimos de crédito?'})
      }}>
        <select name="lot">{[10000,50000,100000].map(n=><option key={n} value={n}>{n} ouro</option>)}</select>
        <input name="price" required type="number" min={1} placeholder="Centésimos de crédito"/>
        <button>Anunciar lote</button>
      </form>
      <h3>Novo anúncio</h3>
      <small>RMT em centésimos de crédito · Somente épicos, lendários e montarias raras.</small>
      {!item?<p>Obtenha um item BoE sem vínculo em combate ou pela ferraria.</p>:
        <form className="stack" onSubmit={e=>{
          e.preventDefault()
          const form=new FormData(e.currentTarget)
          const price=Number(form.get('price')),buyout=Number(form.get('buyout'))
          if(buyout&&buyout<price) return live.setNotice('Compra imediata abaixo do mínimo')
          confirm({action:'list',body:{item:item.id,version:item.version,currency:form.get('currency'),price,buyout:buyout||undefined},
            text:'Anunciar '+item.data.name+' por no mínimo '+fmt(price)+' '+currency(String(form.get('currency')))+(buyout?' e compra imediata por '+fmt(buyout):'')+'?'})
        }}>
          <label>Item da mochila<select value={item.id} onChange={e=>setSelected(+e.target.value)}>{items.map(i=>
            <option key={i.id} value={i.id}>#{i.id} · {i.data.name} +{i.plus} · {c.rarities[i.data.rarity].name}</option>)}</select></label>
          <span className={'q'+item.data.rarity}><ItemIcon slot={item.slot}/> {item.data.name} · {item.data.stats.map((n,i)=>n?'+'+n+' '+c.stats[i]:'').filter(Boolean).join(' · ')}</span>
          <label>Moeda<select name="currency"><option value="gold">Ouro</option><option value="credits">Créditos RMT</option></select></label>
          <label>Lance inicial<input name="price" type="number" min={1} max={p.maxPrice} required/></label>
          <label>Compra imediata (opcional)<input name="buyout" type="number" min={1} max={p.maxPrice}/></label>
          <small>O item fica reservado por {p.listingHours}h. Você pode cancelar até o primeiro lance.</small>
          <button className="primary">Publicar anúncio</button>
        </form>}
    </div>:<>
      <div className="switches"><input type="search" aria-label="Buscar item" placeholder="Buscar item" value={search} onChange={e=>setSearch(e.target.value)}/>
        <button aria-pressed={unit==='gold'} onClick={()=>setUnit('gold')}>Leilão de Ouro</button>
        <button aria-pressed={unit==='credits'} onClick={()=>setUnit('credits')}>Mercado RMT Oficial (R$)</button></div>
      <div className="grid gap-2 sm:grid-cols-3">
        <select aria-label="Raridade" value={rarity} onChange={e=>quality(+e.target.value)}><option value={-1}>Raridades</option>
          {c.rarities.map((v,i)=><option key={i} value={i}>{v.name}</option>)}</select>
        <select aria-label="Slot" value={slot} onChange={e=>space(+e.target.value)}><option value={-3}>Todos os espaços</option>
          {c.slots.map((v,i)=><option key={i} value={i}>{v}</option>)}<option value={-1}>Montaria</option><option value={-2}>Material</option></select>
        <select aria-label="Afinidade de classe" value={job} onChange={e=>profession(+e.target.value)}><option value={-1}>Todas as classes</option>
          {c.classes.map((v,i)=><option key={i} value={i}>{v.name}</option>)}</select>
      </div>
      {job>=0&&<small>Afinidade por atributo principal de qualquer especialização da classe.</small>}
      {!matches.length&&<div className="panel"><h3>Nenhuma oferta encontrada</h3><p>Confira os filtros ou anuncie um item da mochila.</p></div>}
      {matches.map(a=>{
        const own=a.seller===d.user,high=a.bidder===d.user
        const min=Math.max(a.price,a.bid+p.bidIncrement)
        const ref={id:a.id,version:a.version}
        const name=currency(a.currency)
        return <div className="panel stack" key={a.id}>
          <div className="line wrap"><h3 className={'q'+a.data.rarity}><ItemIcon slot={a.slot}/> {a.data.name}{a.plus?' +'+a.plus:''}</h3>
            <small><Clock size={14}/> {date(a.expires_ms)}</small></div>
          <small>#{a.id} · {c.rarities[a.data.rarity].name} · {a.data.stats.map((n,i)=>n?'+'+n+' '+c.stats[i]:'').filter(Boolean).join(' · ')}
            {a.data.legend>=0&&effects[c.legends[a.data.legend].proc]} {own?'· Seu anúncio':high?'· Seu lance lidera':''}</small>
          <div className="line wrap"><b>{a.bid?'Maior lance':'Mínimo'} · {priceLabel(a.bid||a.price,a.currency)}</b>
            {own&&!a.bidder&&<button onClick={()=>act('cancel',ref,'Anúncio cancelado')}>Cancelar anúncio</button>}
            {!own&&a.buyout&&<button className="primary" onClick={()=>confirm({action:'buy',body:ref,
              text:'Comprar '+a.data.name+' por '+priceLabel(a.buyout!,a.currency)+'?'})}>Comprar · {priceLabel(a.buyout,a.currency)}</button>}</div>
          {!own&&!high&&(!a.buyout||min<a.buyout)&&<form className="row" key={a.version} onSubmit={e=>{
            e.preventDefault()
            const amount=Number(new FormData(e.currentTarget).get('amount'))
            confirm({action:'bid',body:{...ref,amount},text:'Reservar '+fmt(amount)+' '+name+' para o lance em '+a.data.name+'? Se outro jogador superar o lance, o saldo volta à carteira.'})
          }}><input required type="number" name="amount" aria-label="Valor do lance" title={name} min={min} max={a.buyout?a.buyout-1:p.maxPrice} defaultValue={min}/>
            <small>{name}</small><button>Dar lance</button></form>}
        </div>
      })}
    </>}
    {confirmation&&<Modal title="Confirmar negociação" close={()=>confirm(undefined)}>
      <p>{confirmation.text}</p><button className="primary" onClick={async()=>{
        const ok=await act(confirmation.action,confirmation.body,'Negociação registrada')
        if(ok&&['list','lot'].includes(confirmation.action)){
          setUnit('currency' in confirmation.body?String(confirmation.body.currency):'credits')
          quality(-1);space(-3);profession(-1);setTab('Meus negócios')
        }
        confirm(undefined)
      }}>Confirmar</button></Modal>}
  </div>
})

export const Pass=section(function Pass({data:d,act,live}){
  const pass=d.pass,level=Math.min(p.freeGems.length,Math.floor(pass.xp/p.pointsPerTier))
  const prizes:Record<string,string>={pet:'Mascote',mount:'Montaria',scroll:'Pergaminho',title:'Título',chest:'Baú',boost:'XP +15%'}
  const hero=live.hero.id
  function reward(tier:number,premium:boolean){
    const taken=pass.claimed.includes((premium?'premium':'free')+tier)
    const locked=level<=tier||premium&&!pass.premium
    return <button disabled={taken||locked} aria-label={(premium?'Premium':'Livre')+' nível '+(tier+1)}
      onClick={()=>act('claim',{season:pass.season,tier,premium},'Recompensa recebida')}>
      {taken?<Check size={16}/>:locked?<LockKeyhole size={14}/>:<Gem size={15}/>}
      {taken?'Coletado':(premium?p.premiumGemsByTier:p.freeGems)[tier]+' gemas · '+prizes[(premium?p.premiumRewards:p.freeRewards)[tier%5]]}</button>
  }
  return <div className="stack">
    <div className="panel vault"><h2>{c.commerce.pass}</h2>
      {d.missions.map((m,i)=><div key={m.key}><b>{i?'Semanais':'Diárias'} · {p.missionXP} XP por meta</b>
        <Meter value={m.count} max={m.targets.at(-1)!} color="xp"/><p>{m.targets.map(n=>Math.min(m.count,n)+'/'+n).join(' · ')} abates</p></div>)}
      {pass.premium<2&&<button onClick={()=>act('elite',{season:pass.season},'Passe Elite ativo')}>Elite +15 níveis · {p.eliteGems-(pass.premium?p.premiumGems:0)} gemas</button>}
      <p>Temporada {pass.season} · Até {date(pass.ends)}</p>
      <div className="line"><b>Nível {level} / {p.freeGems.length}</b><span>{fmt(pass.xp)} pontos</span></div>
      <Meter value={pass.xp} max={p.pointsPerTier*p.freeGems.length}/>
      <small>{p.killPoints} ponto por abate da Warband · {p.pointsPerTier} por nível</small>
    </div>
    <div className="panel stack"><h3>Loja e conveniências</h3>
      <small>Mochila · {p.bag+d.perks.bag} espaços de coleta · Durabilidade {live.hero.state.durability??p.durability}/{p.durability} · Treino {live.hero.state.training??0}</small>
      <small>{d.perks.pet?'Mascote ativo · ':''}{d.perks.mount?'Montaria ativa · ':''}{d.perks.title} {d.perks.boost>d.now?'XP +15% até '+date(d.perks.boost):''}</small>
      <div className="line wrap">{(['bag','scroll'] as const).map((product,i)=>
        <button key={product} onClick={()=>act('shop',{product,hero},'Compra efetuada')}>{['Espaço de mochila','Pergaminho'][i]} · {[p.bagGems,p.scrollGems][i]} gemas</button>)}</div>
      <form className="line" onSubmit={e=>{e.preventDefault();act('redeem',{code:new FormData(e.currentTarget).get('code')},'Cupom aplicado')}}>
        <input required name="code" placeholder="Cupom"/><button>Resgatar</button></form>
      <div className="line wrap">{['chest','repair','train','ore','herbs','dust','potion'].map((resource,i)=>
        <button key={resource} onClick={()=>act('use',{hero,resource},'Concluído')}>{['Abrir baú ('+d.perks.chests+')','Reparar · '+(p.repair+(live.hero.state.repairBill??0))+' ouro','Treinar · '+p.training+' ouro','Embalar minério','Embalar ervas','Embalar pó','Criar poção · '+p.craft+' ouro'][i]}</button>)}</div>
      {live.game.inventory.filter(i=>i.slot===-2).map(i=><button key={i.id} onClick={()=>act('use',{hero,item:i.id,version:i.version,resource:Object.keys(c.commerce).find(k=>c.commerce[k as keyof typeof c.commerce]===i.data.name)},'Consumido')}>Usar {i.data.name}</button>)}

    </div>
    <div className="panel stack">
      <div className="line wrap"><h3>Recompensas</h3>
        {pass.premium?<b>Premium ativo</b>:<button disabled={d.wallet.gems<p.premiumGems} onClick={()=>{
          if(window.confirm('Ativar a trilha premium nesta temporada por '+p.premiumGems+' gemas?'))
            act('premium',{season:pass.season},'Passe premium ativado')
        }}>Premium · {p.premiumGems} gemas</button>}</div>
      <div className="tier"><small>Nível</small><small>Grátis</small><small>Premium</small></div>
      {p.freeGems.map((_,i)=><div key={i} className="tier"><b>{i+1}</b>{reward(i,false)}{reward(i,true)}</div>)}
    </div>
  </div>
})

export const Wallet=section(function Wallet({data:d,act,live}){
  const [tab,setTab]=useState(location.pathname.startsWith('/admin')?'Revisão':'Extrato')
  const [pack,choosePack]=useState(0)
  const [provider,setProvider]=useState(d.providers[0])
  const [amount,setAmount]=useState(p.withdrawMin)
  const w=d.wallet
  const net=Math.floor(amount*p.centsPerCredit/p.unitsPerCredit*Math.round((1-p.withdrawFee)*10000)/10000)
  return <div className="stack">
    <div className="panel vault">
      <h2>Saldo disponível</h2>
      <div className="metrics"><b><Coins/> {fmt(w.gold)} ouro</b><b><Gem/> {fmt(w.gems)} gemas</b>
        <b><CircleDollarSign/> {(w.credits/p.unitsPerCredit).toFixed(2)} créditos RMT</b></div>
      <p><LockKeyhole size={14}/> Escrow · vendas por {p.holdHours}h, lances e saques · {(w.escrow/p.unitsPerCredit).toFixed(2)} créditos e {fmt(w.heldGold)} ouro</p>
    </div>
    {d.holds.map(h=><small key={h.id}>Em quarentena · {priceLabel(h.amount,'credits')} · Liberação em {date(h.until)}</small>)}
    <div className="switches">{['Recarga','Saque','Extrato',...(d.admin?['Revisão']:[])].map(t=>
      <button key={t} aria-pressed={tab===t} onClick={()=>setTab(t)}>{t}</button>)}</div>
    {tab==='Recarga'&&<Modal title="Depósito" close={()=>setTab('Extrato')}>
      <div className="stack mt-4">
      {d.demo&&<>
        <small>Ambiente de demonstração · Sem valor financeiro</small>
        <select aria-label="Pacote de demonstração" value={pack} onChange={e=>choosePack(+e.target.value)}>
          {p.packs.map((v,i)=><option value={i} key={i}>{brl(v.cents)} · {v.gems?v.gems+' gemas':v.credits/p.unitsPerCredit+' créditos'}</option>)}
        </select>
        <button className="primary" onClick={async()=>{if(await act('simulate',{pack},'Pagamento simulado'))setTab('Extrato')}}>Simular Pagamento Pix Aprovado</button>
      </>}
      {!d.demo&&<>
      <small><ShieldCheck size={17}/> {d.providers.length?'Pagamento seguro. Saldo liberado após confirmação do pagamento.':'Recargas indisponíveis. O servidor ainda não está configurado para pagamentos.'}</small>
      <select aria-label="Provedor" onChange={e=>setProvider(e.target.value)}>{d.providers.map(v=><option key={v} value={v}>{v==='mp'?'Pix · Mercado Pago':v==='asaas'?'Pix · Asaas':'Cartão · Stripe'}</option>)}</select>
      <div className="stack">{p.packs.map((pack,idx)=>
        <button className="panel line" key={idx} disabled={!provider} onClick={()=>act('checkout',{pack:idx,provider},'Pedido atualizado')}>
          {pack.credits?<CircleDollarSign/>:<Gem/>}
          {fmt(pack.credits/p.unitsPerCredit||pack.gems)} {pack.credits?'créditos':'gemas'}
          <b>{brl(pack.credits?Math.round(pack.credits*p.centsPerCredit/p.unitsPerCredit):pack.cents)}</b><ArrowRight size={15}/>
        </button>)}</div>
      </>}
      {live.notice&&<p role="status">{live.notice}</p>}<h3>Pedidos recentes</h3>
      {!d.orders.length&&<small>Você ainda não fez uma recarga.</small>}
      {d.orders.map(o=><div className="panel line wrap" key={o.id}>
        <div>{brl(o.cents)} · {o.credits/p.unitsPerCredit||o.gems} {o.credits?'créditos':'gemas'}<small>{date(o.created)} · {status[o.state]}</small></div>
        {d.paymentsEnabled&&o.provider==='stripe'&&(o.state==='open'||o.state==='creating')&&<button onClick={()=>act('resume',{id:o.id},'Pedido atualizado')}>Retomar</button>}
      </div>)}
    </div></Modal>}
    {tab==='Saque'&&<Modal title="Saque via Pix" close={()=>setTab('Extrato')}>
      <form className="panel stack" onSubmit={async e=>{
        e.preventDefault()
        const form=e.currentTarget
        const pix=String(new FormData(form).get('pix')).trim()
        if(window.confirm('Reservar '+fmt(amount)+' centésimos de crédito para saque de '+brl(net)+' na chave '+pix+'?')&&
          await act('withdraw',{amount,pix,method:new FormData(form).get('method')},'Saque enviado para análise')){form.reset();setAmount(p.withdrawMin)}
      }}>
        {live.notice&&<p role="status">{live.notice}</p>}<select name="method"><option value="pix">Pix</option><option value="transfer">Transferência</option></select>
        <small>A equipe verifica e paga o pedido manualmente. Em caso de recusa, os créditos retornam à carteira.</small>
        <label>Centésimos de crédito · mínimo {fmt(p.withdrawMin)}<input type="number" required min={p.withdrawMin} max={Math.min(w.credits,p.withdrawMax)} value={amount||''} onChange={e=>setAmount(Number(e.target.value))}/></label>
        <label>Chave ou dados bancários<input name="pix" autoComplete="off" required minLength={5} maxLength={100} placeholder="E-mail, telefone, documento ou chave aleatória"/></label>
        <small>Taxa de {p.withdrawFee*100}% · Líquido {brl(Math.max(0,net))}</small>
        <button className="primary" disabled={w.credits<amount||amount<p.withdrawMin}>Solicitar saque</button>
      </form>
      {d.withdrawals.map(r=><div key={r.id} className="panel line wrap">
        <div>#{r.id} · {brl(r.cents)} · {status[r.state]}<small>{date(r.created)} · Final {r.pix.slice(-4)}</small></div>
        {r.proof&&<small>Referência {r.proof}</small>}
      </div>)}
    </Modal>}
    {tab==='Extrato'&&<>
      <h3>Movimentações comerciais</h3>
      {!d.history.length&&<small>Nenhuma movimentação registrada.</small>}
      {d.history.map((entry,i)=><div className="panel line wrap" key={i}>
        <div>{labels[entry.action]??entry.action}<small>{date(entry.at)}</small></div>
        <span>{Object.entries(entry.delta).filter(([,n])=>n!==0).map(([k,n])=>(n>0?'+':'')+fmt(n)+' '+units[k]).join(' · ')}</span>
      </div>)}
    </>}
    {tab==='Revisão'&&d.admin&&<Review data={d} act={act}/>}
  </div>
})

export function Review({data:d,act}:Pick<PanelProps,'data'|'act'>){
  return <>
      <p>Assuma o pedido antes de pagar no banco. Confirme apenas após conferir o comprovante. A recusa devolve o saldo.</p>
      {!d.queue.length&&<small>Fila vazia.</small>}
      {d.queue.map(r=>{
        const review=(decision:string,proof?:string)=>act('review',{decision,proof,id:r.id,version:r.version},'Saque atualizado')
        return <div key={r.id} className="panel stack">
          <h3>#{r.id} · {brl(r.cents)} · {status[r.state]}</h3>
          <span>Conta {r.user} · {r.method} {r.pix}</span><small>{date(r.created)} · {(r.amount/p.unitsPerCredit).toFixed(2)} créditos</small>
          {r.user===d.user?<small>Outro administrador precisa revisar este saque.</small>:
            r.admin&&r.admin!==d.user?<small>Em análise por outro administrador.</small>:<>
              {r.state==='pending'?<button onClick={()=>review('processing')}>Assumir análise</button>:
                <form className="stack" onSubmit={e=>{
                  e.preventDefault()
                  if(window.confirm('Confirma o pagamento já efetuado no banco?'))
                    review('paid',String(new FormData(e.currentTarget).get('proof')))
                }}>
                  <label>Referência bancária<input required minLength={6} maxLength={100} name="proof"/></label>
                  <button>Registrar pagamento efetuado</button>
                </form>}
              <button className="danger" onClick={()=>{if(window.confirm('Recusar e devolver os créditos?'))review('rejected')}}>Recusar</button>
            </>}
        </div>
      })}
    </>
}

export const VIP=section(function VIP({data:d,act}){
  return <div className="stack">
    <div className="panel vault"><h2><Crown/> {c.commerce.vip}</h2>
      <p>{b.offlineHours.vip}h de progresso offline · {p.vipFee*100}% de taxa no leilão de ouro</p>
      <p>Filtros automáticos de saque · {b.vipDailyKeys} chaves diárias por instância · Repetição automática</p>
      <small>Extensão pré-paga sem renovação automática. Saldo de {fmt(d.wallet.gems)} gemas.</small>
    </div>
    <div className="panel line wrap"><div><h3><Crown/> {c.commerce.vip}</h3>
      <p>{b.offlineHours.vip}h offline · {d.vip.expires_ms>d.now?'Ativo até '+date(d.vip.expires_ms):'Inativo'}</p></div>
      <button className="primary" disabled={d.wallet.gems<p.vipGems} onClick={()=>{
        if(window.confirm('Usar '+p.vipGems+' gemas para adicionar '+p.vipDays+' dias de VIP?'))
          act('vip',{version:d.vip.version},'VIP atualizado')
      }}>+{p.vipDays} dias · {p.vipGems} gemas</button></div>

  </div>
})
export const Filters=section(function Filters({data:d,act,live}){
  return <div className="panel stack"><h3>Filtros de coleta VIP</h3>
    <small>Aplicados aos próximos drops até os dois limites. Lendários e montarias são preservados.</small>
      {live.game.vip&&<form className="line wrap" onSubmit={e=>{
        e.preventDefault();const f=new FormData(e.currentTarget)
        act('filter',{mode:f.get('mode'),rarity:Number(f.get('rarity')),score:Number(f.get('score'))},'Filtro aplicado')
      }}><select name="mode" defaultValue={d.perks.mode}><option value="keep">Manter</option><option value="sell">Auto-venda</option><option value="salvage">Auto-desencanto</option></select>
        <select name="rarity" defaultValue={d.perks.rarity}>{c.rarities.slice(0,5).map((r,i)=><option key={i} value={i}>Até {r.name}</option>)}</select>
        <label>GS máximo<input name="score" type="number" min={0} defaultValue={d.perks.score}/></label><button>Salvar</button></form>}
  </div>
})
