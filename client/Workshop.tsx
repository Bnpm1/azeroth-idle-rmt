import {mountTitleIndex,rules as r} from '../shared/legacy'
import {c,fmt,b,type Snapshot} from './session'
import {Meter} from './ui'
import {Mount} from './src/features/map-canvas/mounts'
import {EncounterArt} from './EncounterArt'

type Buy=(order:object,price:number,label:string,blocked?:boolean,warning?:string)=>React.ReactNode
export function Workshop({game,buy}:{game:Snapshot,buy:Buy}){
  const {state,community}=game
  const {guild,week,weekly,participated,user}=community
  const {workshop:w,equipped:id,fragments,receipt}=state.legacy
  const {revision}=w,style=w.styles[id],rank=style?.renown??0
  const title=c.mountTitles[mountTitleIndex(rank)]
  const damage=weekly.reduce((sum,row)=>sum+row.damage,0)
  const target=week%c.weeklyHunts.length
  function action(kind:keyof typeof r.workshop,label:string,disabled=false){
    const cost=r.workshop[kind]
    const order=kind==='expedition'?{kind,revision,id:guild?.id,week}:kind==='forge'?{kind,revision}:{kind,revision,id}
    return buy(order,cost.gold,label+' · '+cost.fragments+' fragmentos',disabled||fragments<cost.fragments)
  }
  return <>
    <section className="panel stack">
      <div className="line wrap"><h3>Oficina de montarias</h3><b>{fmt(fragments)} fragmentos · {w.coins} moedas cosméticas</b></div>
      <small>As aparências e o prestígio são individuais por montaria. Nenhuma opção altera a velocidade, o poder da equipe ou as chances de captura.</small>
    </section>
    <div className="collection">
      <section className="panel stack stable">
        {id<0?<b>Equipe uma montaria no estábulo para personalizá-la.</b>:<>
          <Mount id={id} style={style} trail={w.trail}/>
          <h3>{c.mounts[id]} · Prestígio {rank}</h3>
          <b>{title??'Sem título'}</b>
          {style?.astralMount?buy({kind:'toggleAstral',id,revision},0,style.hideAstral?'Mostrar variante astral':'Voltar à pelagem original'):action('astralMount','Variante astral')}
          {style?.armor?buy({kind:'toggleArmor',id,revision},0,style.hideArmor?'Mostrar armadura':'Ocultar armadura'):action('armor','Armadura dourada')}
          {action('renown','Elevar prestígio')}
          <small>O halo evolui com o título. Cada avanço aumenta o grau exibido no mapa.</small>
          <details><summary>Títulos da montaria</summary>{c.mountTitles.map((name,i)=><small key={name}>{r.mountMilestones[i]} · {name}</small>)}</details>
        </>}
      </section>
      <section className="panel stack">
        <small>Expedição de guilda · renovação segunda-feira às 00h UTC</small>
        <h3>{c.weeklyHunts[target]}</h3>
        <EncounterArt mode={1} cycle={target} key={receipt?.key} hit={receipt?.action==='expedition'?receipt.damage:0}/>
        <Meter value={r.expeditionHP-damage%r.expeditionHP} max={r.expeditionHP}/>
        <small>{fmt(r.expeditionHP-damage%r.expeditionHP)} PV · {Math.floor(damage/r.expeditionHP)} vitórias · {weekly.length} participantes</small>
        <b>+{r.expeditionCoins} moeda cosmética por participação</b>
        <small>Uma entrada semanal por conta no nível {b.levelCap}. O dano excedente passa ao próximo alvo.</small>
        {!guild?<b>Entre em uma guilda para participar.</b>:participated?<b>Entrada semanal utilizada</b>:action('expedition','Atacar',state.level!==b.levelCap||!!state.rest)}
        {weekly.map(row=><div className="line" key={row.user}><span>#{row.user}{row.user===user?' · você':''}</span><b>{fmt(row.damage)} de dano</b></div>)}
      </section>
    </div>
    <section className="panel stack">
      <h3>Forja de fragmentos</h3>
      <small>Desbloqueie rastros permanentes para todas as suas montarias e alterne entre eles sem custo.</small>
      <small>As duas receitas rendem {r.forgeCoins} moedas. Use fragmentos extras para poupar {fmt(r.workshop.forge.gold-r.recycle.gold)} de ouro.</small>
      {action('forge','Forjar '+r.forgeCoins+' moedas cosméticas')}
      {buy({kind:'forge',revision,recycle:true},r.recycle.gold,'Reciclar '+r.recycle.fragments+' fragmentos por '+r.forgeCoins+' moedas',fragments<r.recycle.fragments)}
      <div className="legacy-grid">{c.mountTrails.map((name,index)=>{
        const owned=w.trails.includes(index)
        return <section className="panel stable stack" key={name}>
          <Mount id={id<0?0:id} style={style} trail={index}/><b>{name}</b>
          {buy({kind:'trail',id:index,revision},0,owned?w.trail===index?'Desativar':'Usar':r.trailCost+' moedas',!owned&&w.coins<r.trailCost,owned?'':'Desbloquear '+name+' permanentemente.')}
        </section>
      })}</div>
    </section>
  </>
}
