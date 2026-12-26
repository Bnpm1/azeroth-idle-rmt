import {CombatFeed,Sigil} from './Battle'
import {useState} from 'react'
import {LockKeyhole,Check,Skull,Swords,Timer,MapPin,Shield,Plus,Pickaxe,Leaf,Hammer,FlaskConical,Sparkles} from 'lucide-react'
import {b,c,fmt,role,type Live} from './session'
import {Glyph} from './Glyph'
import {Meter,Portrait,Monster,ItemIcon,Role,Scene,effects,passive} from './ui'

export type Page='Combate'|'Mapas'|'Instâncias'|'Inventário'|'Talentos'|'Profissões'|'Mercado'|'Passe'|'Carteira'|'VIP'
export type View={live:Live,go:(p:Page)=>void}

export function Combat({live:{hero:h,game,send},go}:View){
  const s=h.state,z=c.zones[s.zone]
  const cleared=game.zones.some(v=>v.hero===h.id&&v.zone===z.id&&v.cleared)
  const capped=s.level>=z.max
  return <div className="stack">
    <div className="battle">
      <Scene id={s.zone}/>
      <CombatFeed hero={h} overlay/>
      <div className="line">
        <div><span className="eyebrow">{z.region} · Níveis {z.min} – {z.max}</span><h2>{z.name}</h2></div>
        <button onClick={()=>go('Mapas')}><MapPin size={17}/>Mapas</button>
      </div>
      <div className="versus">
        <div><Portrait id={h.race}/><Sigil name={c.classes[h.class].name} job={h.class}/><div className="line"><strong>{h.name}</strong><small>Nv. {s.level}</small></div>
          <Meter value={s.hp} max={h.hp} color="green"/>{fmt(s.hp)} / {fmt(h.hp)} PV
          {s.shield>0&&' + '+fmt(s.shield)}
          <Meter color={'resource r'+h.class} value={h.resource} max={b.resourceMax}/>
          {h.resourceType} · {h.resource}/{b.resourceMax}</div>
        <Swords size={27}/>
        <div><Monster name={s.mob}/><Sigil name={s.mob||z.name}/><strong>{s.mob||'Procurando alvo'}</strong><Meter value={s.enemy} max={h.enemyMax} color="red"/>
          {s.rest?'Recuperação':s.enemy?fmt(s.enemy)+' / '+fmt(h.enemyMax)+' PV':s.mob?'Abatido':'Aguardando'}</div>
      </div>
    </div>
    <div className="panel">
      <div className="line"><h3>Rotação automática</h3><small>{s.rest?'Retorno em '+s.rest+' s':s.buff?'Frasco · '+s.buff+' s':effects[s.proc]||'A cada segundo'}</small></div>
      {!s.rest&&<div className="cast" key={s.kills+'-'+s.rotation+'-'+s.enemy}><span>{h.spec.rotation[s.rotation]}</span></div>}
      <div className="rotation">{h.spec.rotation.map((skill,i)=>
        <span className={s.skill===skill?'active':''} key={i}><Glyph name={h.spec.glyphs[i]}/>{skill}</span>)}</div>
      <div className="line"><span>Experiência</span><span>{capped?'Limite da zona':fmt(s.xp)+' / '+fmt(h.nextXp)+' XP'}</span></div>
      <Meter value={capped?h.nextXp:s.xp} max={h.nextXp} color="xp"/>
      {s.level>=60&&s.level<b.levelCap&&<p>Para ganhar XP, vença uma instância, equipe uma peça +{b.progression.minPlus} ou superior e alcance GearScore {s.level*b.progression.endGear}. Após {b.progression.fullKills} abates no dia UTC, a XP cai para {Math.round(b.progression.fatigue*100)}%.</p>}
      <div className="metrics"><span>{fmt(s.zoneKills?.[s.zone]??0)} abates na zona · {fmt(s.kills)} no total</span><span>{fmt(s.rep)} reputação</span><span title="Abates para garantir um item lendário">Lendário · {fmt(s.pity)} / {fmt(b.pity)}</span></div>
    </div>
    <div className="panel line wrap">
      <div><div className="row"><Sigil name={z.boss} boss/><h3>{z.boss}</h3></div>
        <p>Elite · Nv. {z.max} · Enrage em {b.zoneEnrage} s</p></div>
      {cleared?<button onClick={()=>go('Mapas')}><Check/>Zona concluída</button>:
        <button disabled={!capped||!!s.rest} className="primary" onClick={()=>send('boss')}>{capped?'Desafiar chefe':'Requer nível '+z.max}</button>}
    </div>
    <CombatFeed hero={h}/>
    <div className="panel"><div className="line"><h3>Atributos</h3><span><Shield size={16}/> GearScore {fmt(h.gearScore)}</span></div>
      <p>{c.races[h.race].name} · {passive(h.race)} · {h.spec.magic?'Mágico':'Físico'}</p>
      <div className="metrics">{h.stats.map((v,i)=><span key={i}>{c.stats[i]} <b>{fmt(v)}</b></span>)}
        <span>Poder <b>{fmt(h.power)}</b></span></div>
    </div>
  </div>
}

export function Maps({live:{game,hero,send},go}:View){
  return <><p>Derrote o chefe no nível máximo de cada zona para liberar a rota seguinte.</p>
    <div className="tiles">{c.zones.map(z=>{
      const entry=game.zones.find(v=>v.hero===hero.id&&v.zone===z.id)
      const current=z.id===hero.state.zone
      return <button key={z.id} className="zone" disabled={!entry} aria-pressed={current} onClick={()=>{
        if(!current) send('map',{zone:z.id})
        go('Combate')
      }}>
        <Scene id={z.id}/><div className="line">Nv. {z.min} – {z.max}
          {current?'Atual':!entry?<LockKeyhole size={16}/>:entry.cleared?<Check/>:'Viajar'}</div>
        <small>{z.region} · {fmt(hero.state.zoneKills?.[z.id]??0)} abates</small><h3>{z.name}</h3><small>{z.mobs.join(' · ')}</small><small><Skull size={14}/> {z.boss}</small>
      </button>
    })}</div>
  </>
}
export function Instances({live:{game,hero,send}}:View){
  const [loop,toggle]=useState(false)
  const [team,setTeam]=useState([hero.id])
  const members=game.heroes.filter(h=>team.includes(h.id))
  const valid=members.length>0 && Object.entries(b.party).every(([r,n])=>members.filter(h=>h.spec.role===r).length<=n)
  return <div className="stack">
    <div className="panel">
      <h3>Escolha a equipe</h3>
      <p>Até 1 tanque, 1 curador e 3 DPS. A entrada consome a chave mesmo em derrota. Renovação às 00h UTC.</p>
      <div className="metrics">{game.heroes.map(h=>
        <button key={h.id} aria-pressed={team.includes(h.id)} onClick={()=>setTeam(team.includes(h.id)?team.filter(id=>id!==h.id):[...team,h.id])}>
          <Portrait id={h.race}/><span>{h.name} · {h.state.level}<small>{role(h.spec.role)}</small></span>
        </button>)}</div>
      <label className="check"><input type="checkbox" disabled={!game.vip} checked={loop&&game.vip} onChange={e=>toggle(e.target.checked)}/> Auto-Dungeon Loop · VIP · repetir até derrota ou fim das chaves</label>
      {!valid&&<p role="alert">Revise a composição da equipe.</p>}
    </div>
    <div className="tiles">{c.instances.map((d,i)=>{
      const lock=game.dungeons.find(v=>v.instance===i)
      const keys=Math.max(0,(game.vip?b.vipDailyKeys:b.dailyKeys)-(lock?.day===game.day?lock.attempts:0))
      const ready=valid&&members.every(h=>h.state.level>=d.level&&!h.state.rest)
      return <div className="panel stack" key={i}>
        <div className="line"><span className="eyebrow">{d.type==='raid'?'Raide':'Masmorra'} · Nv. {d.level}</span><small><Timer size={14}/> {b.instanceEnrage}s</small></div>
        <h3>{d.name}</h3><span><Sigil name={d.boss} boss/> {d.boss}</span>
        <small>BoP · {d.tiers.map(t=>'T'+t).join(' / ')}{d.legend>=0&&' · '+c.legends[d.legend].name}</small>
        <button disabled={!ready||!keys} onClick={()=>send('instance',{team,instance:i,loop:loop&&game.vip})}>
          {!keys?'Sem chave hoje':!ready?'Equipe indisponível':loop&&game.vip?'Repetir · até '+keys+' chaves':'Entrar · 1 de '+keys+' chave(s)'}
        </button>
      </div>
    })}</div>
  </div>
}

export function Talents({live:{hero:h,send}}:View){
  const used=h.state.talents.reduce((n,x)=>n+x,0)
  const left=Math.max(0,h.state.level-b.talentStart+1-used)
  const benefits=[b.talentPower,b.talentHealth,b.talentCrit]
  return <div className="stack">
    <div className="panel"><div className="line"><h3><Role name={h.spec.role}/> {h.spec.name}</h3><b>{left} disponíveis</b></div>
      <p>Um ponto por nível a partir do {b.talentStart}. As escolhas são permanentes.</p></div>
    <div className="tree">{h.spec.talents.map((name,i)=>{
      const count=h.state.talents[i],cap=b.talentCaps[i],locked=used<b.talentRequires[i]
      return <div className="panel" key={i}>
        <div className="line"><div><h3>{name}</h3>
          <p>+{(benefits[i]*100).toLocaleString('pt-BR')}% de {['poder','vida','crítico'][i]} por ponto</p></div>
          <button aria-label={'Investir em '+name} onClick={()=>send('talent',{node:i})} disabled={!left||locked||count===cap}>
            {locked?<LockKeyhole/>:<Plus/>}{count}/{cap}
          </button></div>
        <Meter value={count} max={cap}/>
        {locked&&<small>Requer {b.talentRequires[i]} pontos já investidos.</small>}
      </div>
    })}</div>
  </div>
}
export function Jobs({live:{hero:h,send},go}:View){
  const j=h.profession
  const icons=[Pickaxe,Leaf,Hammer,FlaskConical,Sparkles]
  const descriptions=[
    'Coleta minério para a ferraria.','Coleta ervas para a alquimia.',
    'Usa '+b.oreCost+' minérios para forjar um equipamento incomum.',
    'Usa '+b.herbCost+' ervas para curar e aumentar o dano em '+b.buffPower*100+'% por '+b.buffSeconds+' s.',
    'Converte '+b.scrollDust+' pós em um pergaminho. Permite desencantar e aprimorar na mochila.']
  return <div className="stack">
    <div className="panel"><div className="line"><h3>{c.professions[j.job]}</h3><span>Ciclo · {j.elapsed}/{b.professionSeconds} s</span></div>
      <Meter value={j.elapsed} max={b.professionSeconds} color="green"/>
      <div className="metrics"><span><ItemIcon slot={13}/> Minério <b>{j.ore}</b></span><span><ItemIcon slot={14}/> Ervas <b>{j.herbs}</b></span><span><ItemIcon slot={15}/> Pó <b>{j.dust}</b></span><span>Pergaminhos <b>{j.scrolls}</b></span></div>
    </div>
    <small>O trabalho continua offline. Trocar de profissão reinicia o ciclo. A produção aguarda os materiais necessários.</small>
    {c.professions.map((job,i)=>{
      const Icon=icons[i]
      return <div className="panel line wrap" key={i}>
        <div><h3><Icon/> {job}</h3><p>{descriptions[i]}</p></div>
        {i===4&&j.job===4?<button onClick={()=>go('Inventário')}>Abrir mochila</button>:
          <button disabled={i===j.job} onClick={()=>send('profession',{job:i})}>{i===j.job?'Ativa':'Ativar'}</button>}
      </div>
    })}
  </div>
}
