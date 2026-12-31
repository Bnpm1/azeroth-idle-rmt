import {Diadem,Prize} from './design/Heraldry'
import {ledgerGroups} from './ledgerGroups'
import {useSwipe} from './swipe'
import {MarketPanel} from './Market'
import {brl,priceLabel} from './marketPrice'
import {useCallback,useEffect,useRef,useState,type ComponentType} from 'react'
import {Coins,Gem,CircleDollarSign,LockKeyhole,RefreshCw,ShieldCheck,Check,ArrowRight} from './Glyph'
import type {Economy} from '../server/economy'
import type {View} from './Adventure'
import {b,c,fmt,type Live} from './session'
import {Meter,Modal} from './ui'

const p=b.economy
export type PanelProps={data:Economy,live:Live,act:(action:string,fields:object,message:string)=>Promise<boolean>}
const date=(ms:number)=>new Date(ms).toLocaleString('pt-BR',{dateStyle:'short',timeStyle:'short'})
const status={paid:'Pago',expired:'Expirado',creating:'Iniciado',open:'Aguardando pagamento',pending:'Em análise',processing:'Em processamento',rejected:'Recusado'}
const labels:Record<string,string>={
  hunt:'Ouro da caçada',demo_seed:'Saldo de demonstração',supplies:'Suprimentos',shop:'Expansão da Box',
  temple:'Ritual dos Titãs',elite:'Passe Elite',coupon:'Cupom',chest:'Baú',mature:'Custódia liberada',
  lot_hold:'Reserva de lote',lot_delivery:'Lote recebido',lot_close:'Lote encerrado',reserve:'Reserva de lance',release:'Lance devolvido',purchase:'Compra',proceeds:'Venda líquida',
  premium_purchase:'Passe premium',vip_purchase:'VIP',pass_reward:'Recompensa',withdrawal_request:'Reserva para saque',
  withdrawal_rejected:'Saque devolvido',withdrawal_paid:'Saque pago',deposit:'Recarga'}
const units:Record<string,string>={credits:'créditos',escrow:'créditos em reserva',gold:'ouro',heldGold:'ouro reservado',gems:'gemas'}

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
      <div className="line refreshBar" data-alert={!!error||waiting||!data}><small role="status">{error||(waiting?'Processando…':data?'Atualizado em '+date(data.now):'Carregando…')}</small>
        <button className="link" disabled={waiting} onClick={()=>refresh()}><RefreshCw size={15}/>Atualizar</button></div>
      {data&&<fieldset disabled={waiting||!!error}><Panel live={live} data={data} act={act}/></fieldset>}
    </div>
  }
}

export const Market=section(MarketPanel)

export const Pass=section(function Pass({data:d,act,live}){
  const pass=d.pass,level=Math.min(p.freeGems.length,Math.floor(pass.xp/p.pointsPerTier))
  const [start,move]=useState(Math.floor(Math.min(level,p.freeGems.length-1)/5)*5)
  const swipe=useSwipe(step=>{
    const next=start+step*5
    if(next>=0&&next<p.freeGems.length)move(next)
  })
  const [shop,openShop]=useState(false)
  const [upgrade,activate]=useState<'elite'|'premium'|'bag'>()
  const prices={elite:p.eliteGems-(pass.premium?p.premiumGems:0),premium:p.premiumGems,bag:p.bagGems}
  const prizes:Record<string,string>={pet:'Mascote',mount:'Montaria',title:'Título',chest:'Baú',boost:'XP +15%'}
  function reward(tier:number,premium:boolean){
    const taken=pass.claimed.includes((premium?'premium':'free')+tier)
    const locked=level<=tier||premium&&!pass.premium
    const gems=(premium?p.premiumGemsByTier:p.freeGems)[tier]+' gemas'
    const kind=(premium?p.premiumRewards:p.freeRewards)[tier%5]
    const prize=prizes[kind]
    const label=(premium?'Premium':'Livre')+' nível '+(tier+1)+' · '+(taken?'Coletado':gems+' · '+prize)
    return <button disabled={taken||locked} aria-label={label}
      onClick={()=>act('claim',{season:pass.season,tier,premium},'Recompensa recebida')}>
      {taken?<Check size={16}/>:locked?<LockKeyhole size={14}/>:<Gem size={15}/>}
      <span>{premium?'Premium':'Livre'}</span><strong>{taken?'Coletado':gems}</strong>
      {!taken&&<small><Prize kind={kind}/>{prize}</small>}</button>
  }
  return <div className="stack">
    <div className="panel stack rewards">
      <div className="line wrap"><h3>Recompensas · Nível {level}</h3>
        {pass.premium?<b>Premium ativo</b>:<button disabled={d.wallet.gems<p.premiumGems} onClick={()=>activate('premium')}>Premium · {p.premiumGems} gemas</button>}</div>
      <div className="line wrap">
        <button disabled={!start} onClick={()=>move(start-5)}>‹ Voltar</button>
        <button onClick={()=>move(Math.floor(Math.min(level,p.freeGems.length-1)/5)*5)}>Nível atual</button>
        <button disabled={start+5>=p.freeGems.length} onClick={()=>move(start+5)}>Avançar ›</button>
      </div>
      {level<p.freeGems.length?<div className="chapter">
        <small>Próximo marco · Nível {level+1} · {fmt((level+1)*p.pointsPerTier-pass.xp)} pontos restantes</small>
        <Meter value={pass.xp%p.pointsPerTier} max={p.pointsPerTier} color="xp"/>
      </div>:<b>Campanha concluída</b>}
      <div className="trailLabels"><span>Livre</span><span>Premium</span></div>
      <div className="track" {...swipe} key={start}>{p.freeGems.slice(start,start+5).map((_,j)=>{
        const i=start+j
        return <div data-unlocked={i<level} className={i===level?"tier nextTier":"tier"} key={i}>
          <b>Nv. {i+1}</b>{reward(i,false)}{reward(i,true)}
        </div>
      })}</div>

    </div>
    <div className="panel vault season"><h2>{c.commerce.pass}</h2>
      {d.missions.map((m,i)=><div className="mission" key={m.key}><b>{i?'Semanais':'Diárias'} · {p.missionXP} XP por meta</b>
        <Meter value={m.count} max={m.targets.at(-1)!} color="xp"/><p>{m.targets.map(n=>Math.min(m.count,n)+'/'+n).join(' · ')} abates</p></div>)}
      {pass.premium<2&&<button disabled={d.wallet.gems<prices.elite} onClick={()=>activate('elite')}>Elite +15 níveis · {p.eliteGems-(pass.premium?p.premiumGems:0)} gemas</button>}
      <p>Temporada {pass.season} · Até {date(pass.ends)}</p>
      <div className="line"><b>Nível {level} / {p.freeGems.length}</b><span>{fmt(pass.xp)} pontos</span></div>
      <Meter value={pass.xp} max={p.pointsPerTier*p.freeGems.length}/>
      <small>{p.killPoints} ponto por abate da equipe · {p.pointsPerTier} por nível</small>
    </div>
    <button onClick={()=>openShop(true)}>Loja e conveniências · {d.perks.chests} baús</button>
    {shop&&<Modal title="Loja e conveniências" close={()=>openShop(false)}><div className="stack">
      <small>{d.perks.pet?'Mascote ativo · ':''}{d.perks.mount?'Montaria ativa · ':''}{d.perks.title} {d.perks.boost>d.now?'XP +15% até '+date(d.perks.boost):''}</small>
      <button disabled={d.wallet.gems<p.bagGems} onClick={()=>activate('bag')}>+1 espaço na Box · {p.bagGems} gemas</button>
      <form className="line" onSubmit={e=>{e.preventDefault();act('redeem',{code:new FormData(e.currentTarget).get('code')},'Cupom aplicado')}}>
        <input required name="code" placeholder="Cupom"/><button>Resgatar</button></form>
      <button disabled={!d.perks.chests} onClick={()=>act('use',{resource:'chest'},'Baú aberto')}>Abrir baú ({d.perks.chests})</button>
      {live.notice&&<p role="status">{live.notice}</p>}
    </div></Modal>}
    {upgrade&&<Modal title="Confirmar compra" close={()=>activate(undefined)}>
      <p>{{premium:'Passe Premium',elite:'Elite +15 níveis',bag:'Espaço extra na Box'}[upgrade]} · {prices[upgrade]} gemas</p>
      <button className="primary" disabled={d.wallet.gems<prices[upgrade]} onClick={()=>{
        if(upgrade==='bag')act('shop',{product:'bag'},'Compra efetuada')
        else act(upgrade,{season:pass.season},'Passe atualizado')
        activate(undefined)
      }}>Confirmar</button>
    </Modal>}

  </div>
})

export const Wallet=section(function Wallet({data:d,act,live}){
  const [tab,setTab]=useState(location.pathname.startsWith('/admin')?'Revisão':'Extrato')
  const [kind,filter]=useState('all')
  const [limit,show]=useState(8)
  const records=d.history.filter(row=>kind==='all'||Object.entries(row.delta).some(([k,n])=>n!==0&&(kind==='credits'?k==='credits'||k==='escrow':k===kind)))
  const groups=ledgerGroups(records)
  const [pack,choosePack]=useState(0)
  const [provider,setProvider]=useState(d.providers[0])
  const [check,verify]=useState<{amount:number,pix:string,method:string}>()
  const [amount,setAmount]=useState(p.withdrawMin)
  const w=d.wallet
  const net=Math.floor(amount*p.centsPerCredit/p.unitsPerCredit*Math.round((1-p.withdrawFee)*10000)/10000)
  return <div className="stack">
    <div className="panel vault treasury">
      <h2><ShieldCheck/> Saldo disponível</h2>
      <div className="metrics"><b><Coins/> {fmt(w.gold)} ouro</b><b><Gem/> {fmt(w.gems)} gemas</b>
        <b><CircleDollarSign/> {(w.credits/p.unitsPerCredit).toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2})} créditos RMT</b></div>
      <small><LockKeyhole size={14}/> Custódia · {(w.escrow/p.unitsPerCredit).toLocaleString('pt-BR',{minimumFractionDigits:2})} créditos e {fmt(w.heldGold)} ouro</small>
    </div>
    {d.holds.map(h=><small className="releaseTime" key={h.id}>Em custódia · {priceLabel(h.amount,'credits')} · Liberação em {date(h.until)}</small>)}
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
        verify({amount,pix,method:String(new FormData(form).get('method'))})
      }}>
        {live.notice&&<p role="status">{live.notice}</p>}<select name="method"><option value="pix">Pix</option><option value="transfer">Transferência</option></select>
        <small>A equipe verifica e paga o pedido manualmente. Em caso de recusa, os créditos retornam à carteira.</small>
        <b>Disponível · {priceLabel(w.credits,'credits')}</b>
        {w.credits<p.withdrawMin&&<small>Faltam {priceLabel(p.withdrawMin-w.credits,'credits')} para o saque mínimo.</small>}
        <label>Centésimos de crédito · mínimo {fmt(p.withdrawMin)}<input type="number" required min={p.withdrawMin} max={Math.min(w.credits,p.withdrawMax)} value={amount||''} onChange={e=>setAmount(Number(e.target.value))}/></label>
        <label>Chave ou dados bancários<input name="pix" autoComplete="off" required minLength={5} maxLength={100} placeholder="E-mail, telefone, documento ou chave aleatória"/></label>
        <small>Bruto {priceLabel(amount,'credits')} · Taxa de {p.withdrawFee*100}% · Líquido {brl(Math.max(0,net))}</small>
        <button className="primary" disabled={w.credits<amount||amount<p.withdrawMin}>Solicitar saque</button>
      </form>
      {check&&<Modal title="Conferir saque" close={()=>verify(undefined)}>
        <p>{check.method==='pix'?'Pix':'Transferência'} · {check.pix}</p>
        <p>Reservar {(check.amount/p.unitsPerCredit).toFixed(2)} créditos · Bruto {priceLabel(amount,'credits')} · Taxa de {p.withdrawFee*100}% · Líquido {brl(net)}</p>
        <button className="primary" disabled={check.amount>w.credits||amount!==check.amount} onClick={async()=>{
          verify(undefined)
          if(await act('withdraw',check,'Saque enviado para análise')){setAmount(p.withdrawMin);setTab('Extrato')}
        }}>Confirmar saque</button>
      </Modal>}
      {d.withdrawals.map(r=><div key={r.id} className="panel line wrap">
        <div>#{r.id} · {brl(r.cents)} · {status[r.state]}<small>{date(r.created)} · Final {r.pix.slice(-4)}</small></div>
        {r.proof&&<small>Referência {r.proof}</small>}
      </div>)}
    </Modal>}
    {tab==='Extrato'&&<>
      <div className="line wrap"><h3>Extrato · {records.length} registros</h3>
        <select aria-label="Filtrar extrato" value={kind} onChange={e=>{filter(e.target.value);show(8)}}>
          <option value="all">Todas as moedas</option><option value="gold">Ouro</option><option value="gems">Gemas</option><option value="credits">Créditos e custódia</option>
        </select></div>
      {!records.length&&<small>Nenhuma movimentação registrada.</small>}
      {groups.slice(0,limit).map(({day,entries,total},i)=>{
        const lines=entries.map((entry,j)=><div className="entry line wrap" data-debit={Object.values(entry.delta).some(n=>n<0)} key={j}>
        <div>{labels[entry.action]??entry.action}<small>{new Date(entry.at).toLocaleTimeString("pt-BR")}</small></div>
        <span>{Object.entries(entry.delta).filter(([,n])=>n!==0).map(([k,n])=>(n>0?'+':'')+(k==='credits'||k==='escrow'?(n/p.unitsPerCredit).toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2}):fmt(n))+' '+units[k]).join(' · ')}</span></div>)
        return <div className="ledgerRow" key={entries.at(-1)!.at+'-'+i}>
          {day!==groups[i-1]?.day&&<h4>{new Date(entries[0].at).toLocaleDateString('pt-BR',{dateStyle:'long'})}</h4>}
          {entries.length===1?lines:<details><summary>Caçada · {entries.length} registros <b>{total>0?'+':''}{fmt(total)} ouro</b></summary>{lines}</details>}
        </div>
      })}
    </>}
    {tab==='Extrato'&&limit<groups.length&&<button onClick={()=>show(limit+8)}>Mais movimentações · {groups.length-limit} grupos</button>}
    {tab==='Revisão'&&d.admin&&<Review data={d} act={act}/>}
  </div>
})

export function Review({data:d,act}:Pick<PanelProps,'data'|'act'>){
  const [decision,setDecision]=useState<{id:number,version:number,decision:string,proof?:string}>()
  return <>
      {decision&&<Modal title="Revisar decisão" close={()=>setDecision(undefined)}>
        <p>Pedido #{decision.id} · {decision.decision==='paid'?'Confirmar pagamento bancário com referência '+decision.proof+'?':'Recusar e devolver os créditos?'}</p>
        <button className="danger" onClick={()=>{setDecision(undefined);act('review',decision,'Saque atualizado')}}>Confirmar decisão</button>
      </Modal>}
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
                  setDecision({id:r.id,version:r.version,decision:'paid',proof:String(new FormData(e.currentTarget).get('proof'))})
                }}>
                  <label>Referência bancária<input required minLength={6} maxLength={100} name="proof"/></label>
                  <button>Registrar pagamento efetuado</button>
                </form>}
              <button className="danger" onClick={()=>setDecision({id:r.id,version:r.version,decision:'rejected'})}>Recusar</button>
            </>}
        </div>
      })}
    </>
}

export const VIP=section(function VIP({data:d,act}){
  const [review,open]=useState(false)
  return <div className="stack">
    <div className="panel vault royalHall">
      <div className="royalCrest"><Diadem/><h2>{c.commerce.vip}</h2>
        <b>{d.vip.expires_ms>d.now?Math.ceil((d.vip.expires_ms-d.now)/86400000)+' dias restantes':'VIP · '+p.vipDays+' dias'}</b>
      </div>
      <div className="vipHighlights">
        <div><b>+{b.offlineHours.vip-b.offlineHours.free}h</b><small>por ausência</small></div>
        <div><b>{fmt(Math.ceil(10000*b.auctionFee)-Math.ceil(10000*p.vipFee))} ouro</b><small>economizados por venda de 10.000 ouro</small></div>
      </div>
      <div className="perks">
        {['Benefício','Padrão','VIP','Progresso offline',b.offlineHours.free+'h',b.offlineHours.vip+'h','Taxa em ouro',b.auctionFee*100+'%',p.vipFee*100+'%','Encontro astral','Base','+'+b.shiny.vipBonus*100+'%','Taxa RMT',p.rake*100+'%',p.rake*100+'%'].map((v,i)=><span key={i}>{v}</span>)}
      </div>
      <small>O aumento de chance astral respeita o teto do evento.</small>
      <small>Extensão pré-paga sem renovação automática. Saldo de {fmt(d.wallet.gems)} gemas.</small>
    </div>
    <div className="panel line wrap"><div><h3>Duração do VIP</h3>
      <p>{b.offlineHours.vip}h offline · {d.vip.expires_ms>d.now?'Ativo até '+date(d.vip.expires_ms):'Inativo'}</p></div>
      <button className="primary" disabled={d.wallet.gems<p.vipGems} onClick={()=>open(true)}>+{p.vipDays} dias · {p.vipGems} gemas</button></div>
    {review&&<Modal title="Confirmar VIP" close={()=>open(false)}>
      <p>Adicionar {p.vipDays} dias por {p.vipGems} gemas. Saldo restante de {fmt(d.wallet.gems-p.vipGems)} gemas.</p>
      <button className="primary" disabled={d.wallet.gems<p.vipGems} onClick={()=>{open(false);act('vip',{version:d.vip.version},'VIP atualizado')}}>Confirmar</button>
    </Modal>}
  </div>
})
