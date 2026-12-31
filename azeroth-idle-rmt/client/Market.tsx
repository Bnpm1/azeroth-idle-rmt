import {useRealm} from './store'
import {useEffect,useState} from 'react'
import {matches as accepts,type Filters} from '../shared/filters'
import {Details,Avatar} from './Adventure'
import {Coins,Clock,Gavel,LockKeyhole} from './Glyph'
import {Modal,rarityInk} from './ui'
import {b,c,fmt,type Hero} from './session'
import type {Economy} from '../server/economy'
import type {PanelProps} from './Economy'
import {priceLabel,PriceInput,parsePrice} from './marketPrice'

const p=b.economy
const date=(ms:number)=>new Date(ms).toLocaleString('pt-BR',{dateStyle:'short',timeStyle:'short'})
function proceeds(price:number,unit:string,vip:boolean){
  const rate=unit==='credits'?p.rake:vip?p.vipFee:b.auctionFee
  const fee=Math.ceil(price*Math.round(rate*10000)/10000)
  return 'Taxa estimada de '+priceLabel(fee,unit)+' · Líquido de '+priceLabel(price-fee,unit)
}
const currency=(unit:string)=>unit==='gold'?'ouro':'R$'

export function MarketPanel({data:d,act,live}:PanelProps){
  const [tab,setTab]=useState('Ofertas')
  const [f,filter]=useState<Filters>(()=>useRealm.getState().templeSearch?{minScore:b.temple.minScore}:{})
  const [search,setSearch]=useState('')
  const [currencyType,setCurrency]=useState('gold')
  const [lot,setLot]=useState<10000|50000|100000>(10000)
  const [tools,showTools]=useState(false)
  const [order,sortBy]=useState('recent')
  const [opened,inspect]=useState<number>()
  const [sheet,setSheet]=useState(()=>typeof window!=='undefined'&&matchMedia('(max-width:1099px)').matches)
  useEffect(()=>{
    const media=matchMedia('(max-width:1099px)')
    const resize=()=>setSheet(media.matches)
    media.addEventListener('change',resize)
    return ()=>media.removeEventListener('change',resize)
  },[])
  const [compare,choose]=useState(0)
  const [lotMode,setLotMode]=useState(false)
  const [unit,setUnit]=useState('gold')
  const [selected,setSelected]=useState(0)
  const [confirmation,confirm]=useState<{action:string,body:object,text:string,hero?:Hero["data"]|null,preview?:string,payment?:{amount:number,unit:string,release:number}}>()
  const items=live.game.heroes.filter(i=>!i.locked&&i.position===null&&!i.listed&&!d.offers.some(a=>a.item===i.id)).reverse()
  const item=items.find(i=>i.id===selected)
  const payment=confirmation?.payment
  const balance=payment?.unit==='credits'?d.wallet.credits:d.wallet.gold
  const remaining=payment?balance+payment.release-payment.amount:0
  const minSale=currencyType==='credits'?p.heroCredits[0]:1
  const maxSale=currencyType==='credits'?p.heroCredits[1]:p.goldLimitByRarity[item?.data.rarity??0]
  const matches=d.offers.filter(a=>(tab==='Ofertas'||a.seller===d.user||a.bidder===d.user)&&
    accepts(a.data,f)&&
    (!unit||a.currency===unit)&&(a.data?.name??c.commerce.lot).toLowerCase().includes(search.trim().toLowerCase()))
  matches.sort((a,b)=>order==='price'?(a.bid||a.price)-(b.bid||b.price):
    order==='score'?(b.data?.score??-1)-(a.data?.score??-1):
    order==='end'?a.expires_ms-b.expires_ms:b.id-a.id)
  const current=matches.find(a=>a.id===opened)??(sheet?undefined:matches[0])
  function detail(a:Economy['offers'][number]){
    const own=a.seller===d.user,high=a.bidder===d.user
    const min=Math.max(a.price,a.bid+p.bidIncrement)
    const ref={id:a.id,version:a.version}
    const name=currency(a.currency),title=a.data?.name??c.commerce.lot+' '+a.lot
    const hero=a.data
    const against=live.game.heroes.find(h=>h.id===compare)?.data
    return <section className="lotBody stack" key={a.id} aria-label={title}>
      <small><Clock size={14}/> Encerra em {date(a.expires_ms)} · #{a.id}</small>
      {hero?<><Details d={hero} zoom/>
        <label>Comparar com a Box<select value={compare} aria-label="Comparar com a Box" onChange={e=>choose(+e.target.value)}>
          <option value={0}>Escolha um herói…</option>
          {live.game.heroes.map(h=><option key={h.id} value={h.id}>{h.data.name} · {h.data.score.toFixed(2)} · #{h.id}</option>)}
        </select></label>
        {against&&<div className="comparison">
          <small>Atributo</small><b>Oferta</b><b>Box</b>
          {['Nota','Despertar','Pureza %','IVs'].map((title,i)=>{
            const values=(h:typeof hero)=>[h.score,h.p,h.purity,h.total][i]
            const pair=[values(hero),values(against)]
            return <div key={title}><small>{title}</small>{pair.map((v,j)=><span key={j} className={v>pair[1-j]?'higher':''}>{v.toFixed([2,0,1,0][i])}</span>)}</div>
          })}
          <div><small>Índole</small><span>{c.natures[hero.nature].name}</span><span>{c.natures[against.nature].name}</span></div>
          <small className="verdict">{hero.score===against.score?'Mesma nota':(hero.score>against.score?'+':'')+(hero.score-against.score).toFixed(2)+' na nota'} · {hero.total>=against.total?'+':''}{hero.total-against.total} IVs · {hero.score>=b.temple.minScore?'Nota para o Templo':'Abaixo do Templo'}</small>
        </div>}
      </>:<h3>{title}</h3>}
      <div className="bidActions stack">
          <div className="line wrap"><b>{a.bid?'Maior lance':'Mínimo'} · {priceLabel(a.bid||a.price,a.currency)}</b>
            {own&&!a.bidder&&<button onClick={()=>act('cancel',ref,'Anúncio cancelado')}>Cancelar anúncio</button>}
            {!own&&!!a.buyout&&<button className="primary" onClick={()=>confirm({action:'buy',body:ref,hero:a.data,payment:{amount:a.buyout!,unit:a.currency,release:high?a.bid:0},
              text:'Comprar '+title+' por '+priceLabel(a.buyout!,a.currency)+'?'})}>Comprar · {priceLabel(a.buyout,a.currency)}</button>}</div>
          {!own&&!high&&(!a.buyout||min<a.buyout)&&<form className="row" key={a.version} onSubmit={e=>{
            e.preventDefault()
            const amount=parsePrice(String(new FormData(e.currentTarget).get('amount')),a.currency)
            confirm({action:'bid',hero:a.data,payment:{amount,unit:a.currency,release:0},body:{...ref,amount},text:'Reservar '+priceLabel(amount,a.currency)+' para o lance em '+title+'? Se outro jogador superar o lance, o saldo volta à carteira.'})
          }}><PriceInput name="amount" unit={a.currency} label={'Valor do lance em '+name} min={min} max={a.buyout?a.buyout-1:p.maxPrice} initial={min}/>
            <small>{name}</small><button>Dar lance</button></form>}
      </div>
    </section>
  }
  return <div className="stack exchangeBook">
    <div className="switches marketTabs">{['Ofertas','Meus negócios','Anunciar','Vendas'].map(t=>
      <button key={t} aria-pressed={tab===t} aria-label={t} onClick={()=>{if(t==='Anunciar'&&tab!==t)setSelected(items[0]?.id??0);inspect(undefined);setTab(t);setSearch('')}}>{t==='Meus negócios'?'Negócios':t}</button>)}</div>
    {tab==='Vendas'?<section className="panel stack"><h3>Histórico de vendas</h3>
      {!d.sales.length&&<p>Nenhuma venda registrada.</p>}
      {d.sales.map(s=><div className="line wrap" key={s.id}><div>{s.name||'#'+s.id}<small>{date(s.at)}</small></div>
        <span>Bruto {priceLabel(s.price,s.currency)} · Taxa {priceLabel(s.fee,s.currency)} · Líquido {priceLabel(s.price-s.fee,s.currency)}</span></div>)}</section>:
    tab==='Anunciar'?<div className="panel stack">
      <div className="switches">
        <button aria-pressed={!lotMode} onClick={()=>setLotMode(false)}>Herói da Box</button>
        <button aria-pressed={lotMode} onClick={()=>setLotMode(true)}>Lote de ouro</button>
      </div>
      {lotMode?<><h3>Pacote fechado de ouro</h3>
      <form className="line wrap" onSubmit={e=>{
        e.preventDefault()
        const price=parsePrice(String(new FormData(e.currentTarget).get('price')),'credits')
        confirm({action:'lot',body:{lot,price},preview:proceeds(price,'credits',false),text:'Reservar '+fmt(lot)+' ouro por '+priceLabel(price,'credits')+'?'})
      }}>
        <select name="lot" aria-label="Quantidade de ouro" value={lot} onChange={e=>setLot(+e.target.value as typeof lot)}>{[10000,50000,100000].map(n=><option key={n} value={n}>{n} ouro</option>)}</select>
        <label>Preço em R$<PriceInput key={lot} name="price" unit="credits" min={p.bounds[lot][0]} max={p.bounds[lot][1]} label="Preço em reais"/></label>
        <small>{priceLabel(p.bounds[lot][0],'credits')} a {priceLabel(p.bounds[lot][1],'credits')}</small>
        <button>Anunciar lote</button>
      </form>
      </>:<>
      <small>Heróis desbloqueados da Box</small>
      {!items.length?<p>Nenhum herói disponível.</p>:!item?<button onClick={()=>setSelected(items[0].id)}>Selecionar herói disponível</button>:
        <form key={item.id} className="stack" onSubmit={e=>{
          e.preventDefault()
          const form=new FormData(e.currentTarget)
          const price=parsePrice(String(form.get('price')),currencyType)
          const buyout=form.get('buyout')?parsePrice(String(form.get('buyout')),currencyType):undefined
          if(buyout&&buyout<price) return live.setNotice('Compra imediata abaixo do mínimo')
          confirm({action:'list',hero:item.data,body:{item:item.id,version:item.version,currency:form.get('currency'),price,buyout:buyout||undefined},
            preview:proceeds(price,String(form.get('currency')),live.game.vip),text:'Anunciar #'+item.id+' · '+item.data.name+' por no mínimo '+priceLabel(price,currencyType)+(buyout?' e compra imediata por '+priceLabel(buyout,currencyType):'')+'?'})
        }}>
          <label>Herói da Box<select value={item.id} onChange={e=>setSelected(+e.target.value)}>{items.map(i=>
            <option key={i.id} value={i.id}>#{i.id} · {i.data.name} · {i.data.score.toFixed(2)}</option>)}</select></label>
          <details><summary>Conferir atributos</summary><Details d={item.data}/></details>
          <label>Moeda<select name="currency" value={currencyType} onChange={e=>setCurrency(e.target.value)}><option value="gold">Ouro</option><option value="credits">Créditos RMT</option></select></label>
          <label>Lance inicial em {currency(currencyType)}<PriceInput key={currencyType} name="price" label={"Lance inicial em "+currency(currencyType)} unit={currencyType} min={minSale} max={maxSale}/></label>
          <label>Compra imediata em {currency(currencyType)} (opcional)<PriceInput key={currencyType} name="buyout" label={"Compra imediata em "+currency(currencyType)} unit={currencyType} min={minSale} max={maxSale} optional/></label>
          <small>Faixa permitida · {priceLabel(minSale,currencyType)} a {priceLabel(maxSale,currencyType)}</small>
          <small>O herói fica reservado por {p.listingHours}h. Você pode cancelar até o primeiro lance.</small>
          <button className="primary">Publicar anúncio</button>
        </form>}</>}
    </div>:<>
      <div className="marketSearch">
        <div className="currencyTabs">
          <button aria-pressed={unit==='gold'} onClick={()=>{inspect(undefined);setUnit('gold')}}><Coins/> Ouro</button>
          <button aria-pressed={unit==='credits'} onClick={()=>{inspect(undefined);setUnit('credits')}}>RMT (R$)</button>
        </div>
        <input type="search" aria-label="Buscar herói ou lote" placeholder="Herói ou lote" value={search} onChange={e=>setSearch(e.target.value)}/>
        <button className="filterGate" aria-haspopup="dialog" onClick={()=>showTools(true)}>Filtros · {Object.values(f).filter(v=>v!==undefined).length}</button>
      </div>
      {f.minScore!==undefined&&<button className="scoreFilter" onClick={()=>filter({...f,minScore:undefined})}>
        {f.minScore===b.temple.minScore?'Templo · ':''}Nota ≥ {f.minScore.toFixed(2)}　×
      </button>}
      {tools&&<Modal title="Filtrar e ordenar" close={()=>showTools(false)}>
        <div className="marketFilters stack">
      <div className="tradeShortcuts">
        {[b.temple.minScore,8.5].map(n=><button key={n} aria-pressed={f.minScore===n} onClick={()=>filter({...f,minScore:f.minScore===n?undefined:n})}>{n===b.temple.minScore?'Templo':'Nota'} ≥ {n.toFixed(2)}</button>)}
        <button aria-pressed={!!f.shiny} onClick={()=>filter({...f,shiny:f.shiny?undefined:true})}>✦ Astral</button>
      </div>
      <select aria-label="Ordenar ofertas" value={order} onChange={e=>sortBy(e.target.value)}>
        <option value="recent">Mais recentes</option><option value="price">Menor lance</option>
        <option value="score">Maior nota</option><option value="end">Acabam antes</option>
      </select>
      <div className="criteria">
        {([['rarity','Raridade',c.rarities],['p','Despertar',c.awakening],['band','Pureza',c.purity],['nature','Índole',c.natures.map(n=>n.name)]] as const).map(([key,title,values])=>
          <select key={key} aria-label={title} value={f[key]??''} onChange={e=>filter({...f,[key]:e.target.value===''?undefined:+e.target.value})}>
            <option value="">{title}</option>{values.map((v,i)=><option key={i} value={i+Number(key==='p')}>{key==='p'?'P'+(i+1)+' · ':''}{v}</option>)}</select>)}
        {(['minTotal','minIV','minScore'] as const).map((key,i)=><label key={key}>{['Soma IV mínima','Cada IV mínimo','Nota mínima'][i]}
          <input type="number" min={0} max={[124,31,10][i]} step={i===2?.01:1} value={f[key]??''} onChange={e=>filter({...f,[key]:e.target.value===''?undefined:+e.target.value})}/></label>)}

        <button onClick={()=>{filter({});sortBy('recent')}}>Limpar filtros</button>
      </div>
        <button className="primary" onClick={()=>showTools(false)}>Ver ofertas · {matches.length}</button>
        </div>
      </Modal>}
      <div className="line wrap resultCount"><b>{matches.length} {matches.length===1?'oferta':'ofertas'}</b>
        <small>{unit==='gold'?fmt(d.wallet.gold)+' ouro disponível':priceLabel(d.wallet.credits,'credits')+' disponíveis em créditos'}</small></div>
      {!matches.length&&<div className="panel"><h3>Nenhuma oferta encontrada</h3><p>Confira os filtros ou anuncie um herói da Box.</p><button onClick={()=>{filter({});setSearch('')}}>Limpar busca e filtros</button></div>}
      <div className="tradeDesk">
        <div className="lots">{matches.map(a=>{
          const own=a.seller===d.user,high=a.bidder===d.user
          const title=a.data?.name??c.commerce.lot+' '+a.lot
          const active=current?.id===a.id
          const ink=a.data?rarityInk[a.data.rarity]:'#ffd775'
          return <article key={a.id}>
          <button className="auctionRow" style={{'--quality':ink} as React.CSSProperties} aria-expanded={active} aria-haspopup={sheet?"dialog":undefined} onClick={()=>{choose(0);inspect(a.id)}}>
            <span className="lotSeal" style={{color:ink}}>{a.data?<Avatar {...a.data}/>:<Coins/>}</span>
            <span className="lotName"><strong style={{color:ink}}>{a.data?.shiny?'✦ ':''}{title}</strong>
              <small>{a.data?c.rarities[a.data.rarity]+' · P'+a.data.p+' · Nota\u00a0'+a.data.score.toFixed(2):'Lote de ouro'}</small>
              <small className="expiry">Até {date(a.expires_ms)}</small>
              {(own||high)&&<em>{own?'Seu anúncio':'Seu lance lidera'}</em>}
            </span>
            <span className="lotPrice"><b>{priceLabel(a.bid||a.price,a.currency)}</b>
              <small>{a.bid?'Maior lance':'Mínimo'}</small>
              {!!a.buyout&&<small>Compra · {priceLabel(a.buyout,a.currency)}</small>}
            </span>
          </button>
          </article>
        })}</div>
        {current&&(sheet?<Modal title="Inspecionar oferta" close={()=>inspect(undefined)}>{detail(current)}</Modal>:detail(current))}
      </div>
    </>}
    <details className="vault exchange"><summary><Gavel/> Taxas e custódia · {p.holdHours}h</summary>
      <p>Ouro · {b.auctionFee*100}% ou {p.vipFee*100}% VIP · RMT · {p.rake*100}% e custódia por {p.holdHours}h</p>
      <span><LockKeyhole size={15}/> Em reserva · {(d.wallet.escrow/p.unitsPerCredit).toFixed(2)} créditos e {fmt(d.wallet.heldGold)} ouro</span>
    </details>
    {confirmation&&<Modal title="Confirmar negociação" close={()=>confirm(undefined)}>
      {confirmation.hero&&<details><summary>Conferir atributos · Nota {confirmation.hero.score.toFixed(2)}</summary><Details d={confirmation.hero} zoom/></details>}
      <p>{confirmation.text}</p>
      {payment&&confirmation.action==='buy'&&<small>Entrega ao concluir a compra. O valor será debitado do seu saldo.</small>}
      {payment&&<>
        <dl className="receipt">
          <dt>Disponível</dt><dd>{priceLabel(balance,payment.unit)}</dd>
          {payment.release>0&&<><dt>Lance liberado</dt><dd>+{priceLabel(payment.release,payment.unit)}</dd></>}
          <dt>{confirmation.action==='buy'?'Compra':'Reserva'}</dt><dd>−{priceLabel(payment.amount,payment.unit)}</dd>
          <dt>Saldo previsto</dt><dd>{priceLabel(remaining,payment.unit)}</dd>
        </dl>
        {remaining<0&&<p role="alert">Saldo insuficiente.</p>}
        {payment.unit==='credits'&&<small>Pagamento com créditos RMT. Na venda, a taxa de {p.rake*100}% é descontada do vendedor e o líquido fica em custódia por {p.holdHours}h.</small>}
      </>}
      {confirmation.preview&&<p>{confirmation.preview} no preço inicial. A taxa final depende da venda.</p>}<button className="primary" disabled={remaining<0} onClick={async()=>{
        const ok=await act(confirmation.action,confirmation.body,'Negociação registrada')
        if(ok&&['list','lot'].includes(confirmation.action)){
          setUnit('currency' in confirmation.body?String(confirmation.body.currency):'credits')
          filter({});setTab('Meus negócios')
        }
        confirm(undefined)
      }}>{payment?(confirmation.action==='buy'?'Comprar por ':'Reservar ')+priceLabel(payment.amount,payment.unit):'Confirmar anúncio'}</button></Modal>}
  </div>
}
