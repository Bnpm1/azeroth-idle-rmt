import {Workshop} from './Workshop'
import {EncounterArt} from './EncounterArt'
import {useState} from 'react'
import {Hammer,Castle,Crown,Feather,Shield,Swords} from 'lucide-react'
import {fortress,fortressGoal,pool,prestigeCost,rules as r,titleIndex} from '../shared/legacy'
import {Avatar,type View} from './Adventure'
import {b,c,fmt} from './session'
import {Meter} from './ui'
import {Mount} from './src/features/map-canvas/mounts'
import './legacy.css'

const tabs=['Progressão','Montarias','Guilda','Chefe e raide','Oficina']
const icons=[Crown,Feather,Castle,Swords,Hammer]
const gold=(n:number)=>fmt(n)+' ouro'
const percent=(v:number)=>(100*v).toLocaleString('pt-BR',{maximumFractionDigits:2})+'%'
export function Legacy({live:{game,send}}:View){
  const [tab,select]=useState(0),[name,setName]=useState(''),[amount,setAmount]=useState('50000')
  const {state,community,heroes,wallet}=game,l=state.legacy
  const {guild,directory,members,targets,today,user}=community
  const castle=fortress(guild?.gold??0)
  const options=pool(l.mounts),total=options.reduce((n,m)=>n+m.weight,0)
  const receipt=l.receipt,level=state.level===b.levelCap
  const team=heroes.filter(h=>h.position!==null)
  const title=c.prestigeTitles[titleIndex(l.prestige)]
  const cost=prestigeCost(l.prestige),boxCost=r.boxCosts[l.boxes]
  const priceButton=(order:object,price:number,label:string,blocked=false,warning='')=>
    <button disabled={blocked||wallet.gold<price} onClick={()=>{
      if((price||warning)&&!confirm(label+'? '+(price?'Custo de '+gold(price)+'. ':'')+warning))return
      send('legacy',{order,price,key:crypto.randomUUID()})
    }}>{label}{price?' · '+gold(price):''}</button>
  return <div className="legacy stack">
    <div className="legacy-tabs">{tabs.map((text,i)=>{
      const Icon=icons[i]
      return <button key={text} aria-pressed={tab===i} onClick={()=>select(i)}><Icon size={18}/>{text}</button>
    })}</div>
    {receipt&&<div role="status" key={receipt.key} className="legacy-result row wrap">
      {receipt.action==='roll'||receipt.action==='buyMount'?<><Mount id={receipt.id}/><b>Nova montaria · {c.mounts[receipt.id]}</b></>:
       receipt.action==='fight'?<><Swords/><b>{receipt.id?'Raide':'Chefe mundial'} · {fmt(receipt.damage)} de dano</b>
        <span>{receipt.drop?'+1 fragmento de montaria':'Sem fragmento nesta tentativa'}</span></>:
       <b>{receipt.action==='equip'?(receipt.id<0?'Montaria guardada':c.mounts[receipt.id]+' equipada'):'Última ação concluída'}</b>}
      {!!receipt.spentFragments&&<span>−{receipt.spentFragments} fragmentos</span>}
      {!!receipt.coins&&<span>{receipt.coins>0?'+':''}{receipt.coins} moedas cosméticas</span>}
      {receipt.paid>0&&<span>−{gold(receipt.paid)}</span>}
    </div>}
    {tab===0&&<>
      <div className="collection">
        <section className="panel stack">
          <h3>Prestígio · {l.prestige}</h3>
          <small>{title??'Sem título'} · 1 XP por abate a partir do nível {b.levelCap}</small>
          <Meter value={l.xp} max={r.prestigeXP} color="xp"/>
          <b>{fmt(l.xp)} XP guardados</b>
          {cost===undefined?<strong>Prestígio máximo</strong>:priceButton({kind:'prestige',rank:l.prestige},cost,'Avançar por '+fmt(r.prestigeXP)+' XP',!level||l.xp<r.prestigeXP)}
          <details><summary>Títulos no mapa</summary>{r.prestige.map(([limit,fee],i)=><small key={limit}>{limit} · {c.prestigeTitles[i]} · {gold(fee)} por avanço</small>)}</details>
        </section>
        <section className="panel stack">
          <h3>Hero Box · {heroes.length} / {game.capacity}</h3>
          <small>Expansões permanentes · {l.boxes} de {r.boxCosts.length}</small>
          <Meter value={heroes.length} max={game.capacity}/>
          <b>{fmt(Math.max(0,game.capacity-heroes.length))} espaços livres</b>
          {boxCost===undefined?<strong>Capacidade máxima em ouro</strong>:priceButton({kind:'expand',rank:l.boxes},boxCost,'Adicionar '+r.boxSlots+' espaços')}
        </section>
      </div>
      <section className="panel stack">
        <h3>Vínculo de Alma</h3>
        <small>Cada grau concede +{percent(r.bondBonus)} aos quatro atributos. Os abates da equipe contam para cada integrante ativo. Vender o herói apaga o vínculo e seus abates. A nota genética permanece igual.</small>
        {team.map(h=>{
          const rank=h.bond??0,kills=h.battles??0,need=(rank+1)*r.bondKills,fee=r.bondCosts[rank]
          return <div className="bond-row row wrap" key={h.id}>
            <Avatar species={h.data.species} shiny={h.data.shiny}/>
            <div><b>{h.data.name} · {rank}/{r.bondCosts.length}</b>
              <small>+{percent(rank*r.bondBonus)} · {fmt(kills)} {fee?' / '+fmt(need):''} abates</small>
              <Meter value={kills} max={fee?need:Math.max(kills,1)}/>
            </div>
            {fee?priceButton({kind:'bond',id:h.id,version:h.version},fee,'Fortalecer',kills<need):<strong>Vínculo máximo</strong>}
          </div>
        })}
      </section>
    </>}
    {tab===1&&<>
      <section className="panel stack">
        <div className="line wrap"><h3>Estábulo · {l.mounts.length} / {c.mounts.length}</h3><b>{l.fragments} fragmentos</b></div>
        <Meter value={l.fragments} max={r.fragments}/>
        <small>Chefes mundiais e raides concedem fragmentos. Cada sorteio remove as montarias já obtidas da lista. Equipe uma para viajar {percent(r.mountSpeed-1)} mais rápido no modo Explorar.</small>
        {options.length?priceButton({kind:'roll'},0,'Sortear por '+r.fragments+' fragmentos',l.fragments<r.fragments,'Os fragmentos serão consumidos.'): <b>Coleção completa</b>}
      </section>
      <button onClick={()=>select(4)}>Ir à oficina · personalizar e usar fragmentos</button>
      <div className="legacy-grid">{c.mounts.map((name,id)=>{
        const owned=l.mounts.includes(id),equipped=l.equipped===id
        return <section key={name} className="panel stable stack">
          <Mount id={id} style={l.workshop.styles[id]} trail={l.workshop.trail}/><h3>{name}</h3>
          <small>{owned?equipped?'Equipada':'Na coleção':percent(r.mountWeights[id]/total)+' no próximo sorteio'}</small>
          {owned?priceButton({kind:'equip',id:equipped?-1:id},0,equipped?'Guardar':'Equipar'):priceButton({kind:'buyMount',id},r.mountPrices[id],'Comprar')}
        </section>
      })}</div>
    </>}
    {tab===4&&<Workshop game={game} buy={priceButton}/>}
    {tab===2&&(guild?<section className="panel stack">
      <div className="line wrap"><h3><Castle/> {guild.name}</h3><b>{members.length} / {r.guildSize} integrantes</b></div>
      <b>Fortaleza · nível {castle.level} · +{percent(castle.level*r.fortBonus)} de dano na raide</b>
      {castle.cost?<><Meter value={castle.progress} max={castle.cost}/>
        <small>{fmt(castle.progress)} / {gold(castle.cost)} para o próximo nível. Toda contribuição é permanente e não pode ser sacada.</small>
        <div className="row wrap">
          <input aria-label="Ouro para a fortaleza" type="number" min="1" max={fortressGoal-guild.gold} value={amount} onChange={e=>setAmount(e.target.value)}/>
          {priceButton({kind:'donate',amount:+amount,id:guild.id},+amount,'Contribuir',!Number.isSafeInteger(+amount)||+amount<1||+amount>fortressGoal-guild.gold,'A doação não tem reembolso.')}
        </div></>:<b>Fortaleza máxima</b>}
      <h3>Contribuições · {gold(guild.gold)}</h3>
      {members.map(m=><div key={m.user} className="line"><span>{m.user===guild.leader?'♛ ':''}#{m.user}{m.user===user?' · você':''}</span><b>{gold(m.donated)}</b></div>)}
      {priceButton({kind:'leave',id:guild.id},0,'Sair da guilda',false,members.length===1?'A última saída dissolve a fortaleza e perde todo o progresso.':'O ouro fica na fortaleza. Se você lidera, assume o maior contribuinte restante.')}
    </section>:<>
      <div className="panel stack"><h3>Fundar guilda</h3>
        <small>Construa uma fortaleza, reúna até {r.guildSize} integrantes e abra a raide coletiva. O ouro da fundação é consumido.</small>
        <input aria-label="Nome da guilda" placeholder="Nome da guilda" maxLength={24} value={name} onChange={e=>setName(e.target.value)}/>
        {priceButton({kind:'create',name},r.guildCost,'Fundar',name.trim().length<3)}
      </div>
      <div className="panel stack"><h3>Guildas abertas</h3>
        {!directory.length&&<small>Nenhuma guilda com vagas neste momento.</small>}
        {directory.map(g=><div className="line wrap" key={g.id}>
          <b>{g.name} · {g.size}/{r.guildSize}</b>{priceButton({kind:'join',id:g.id},0,'Entrar')}
        </div>)}
      </div>
    </>)}
    {tab===3&&<>
      <small>A partir do nível {b.levelCap} · uma entrada grátis por modalidade. Os alvos e as entradas se renovam às 00h UTC. Cada incursão resolve {r.turns} rodadas de ataque dos heróis vivos. Ao derrotar o alvo, o dano excedente passa ao próximo.</small>
      <div className="collection">{targets.map((target,mode)=>{
        const names=mode?c.raids:c.worldBosses
        const config=r.targets[mode]
        const price=target?r.entry[target.entries]:undefined
        return <section className="panel stack" key={mode}>
          <small>{mode?'Raide de guilda':'Chefe mundial'}</small>
          <h3><Shield/> {names[today%names.length]}</h3>
          <EncounterArt mode={mode} cycle={today%names.length} key={receipt?.key} hit={receipt?.action==="fight"&&Number(receipt.id>0)===mode?receipt.damage:0}/>
          {!target?<button onClick={()=>select(2)}>Entrar em uma guilda</button>:<>
            <Meter value={target.remaining} max={config.hp}/>
            <small>{fmt(target.remaining)} / {fmt(config.hp)} PV · {target.kills} vitórias hoje</small>
            <b>{config.drop}% de chance de +1 fragmento por ataque</b>
            <small>Seu dano · {fmt(target.mine)} · {target.entries}/{r.entry.length} entradas usadas</small>
            {price===undefined?<b>Entradas esgotadas</b>:priceButton({kind:'fight',mode,day:today,entry:target.entries},price,price?'Atacar':'Ataque grátis',!level||!!state.rest)}
            <h3>Maiores danos</h3>
            {target.hits.map((hit,i)=><div className="line" key={hit.user}><span>{i+1} · #{hit.user}{user===hit.user?' · você':''}</span><b>{fmt(hit.damage)}</b></div>)}
            {!target.hits.length&&<small>O primeiro ataque de hoje ainda está disponível.</small>}
          </>}
        </section>
      })}</div>
      <button onClick={()=>select(1)}>Ir ao estábulo · {l.fragments} fragmentos</button>
    </>}
  </div>
}
