from pathlib import Path
p=Path('client/Adventure.tsx')
s=p.read_text().replace('useId,useState','useEffect,useRef,useState').replace('import {b,c,type','import {Glyph} from "./Glyph"\nimport {b,c,fmt,type')
s=s[:s.index('  const def=c.heroes')] + '''  const index=species+1
  const offset=-(Math.floor(index/12)+(shiny?8:0))*48
  return <span className="avatar" aria-hidden="true" style={{backgroundPosition:(-index%12*48)+'px '+offset+'px'}}/>
}
'''+s[s.index('export function Details'):]
s=s.replace('  const s=g.state,e=s.enemy,front=', '''  const metrics=live.feed?.rates()
  const s=g.state,e=s.enemy,front=''')
a=s.index('  return <div className="stack">',s.index('export function Combat'))
j=s.index('    {s.level===',a)
s=s[:a]+'''  const lastEnemy=live.feed?.latest?.beat
  const foe=e??(lastEnemy?.zone===s.zone?lastEnemy.enemy:null)
  return <div className="stack hunt">
    <section className="arena">
      <div className="battleHeads">
        <div>{front?<><Avatar {...front.data}/><div>{front.data.name}
          <Meter value={front.hp} max={front.stats[0]} color="green"/><small>{front.hp} / {front.stats[0]} HP</small></div></>:'Em recuperação'}</div>
        <div className="versus">VS</div>
        <div>{foe&&!s.rest?<><div>{foe.shiny?'✦ ':''}{c.heroes[foe.species].name}
          <Meter value={e?.hp??0} max={foe.max} color="red"/><small>{e?e.hp+' / '+e.max+' HP':'Abatido'}</small></div><Avatar {...foe}/></>:'À procura…'}</div>
      </div>
      <Arena live={live} mode={mode}/>
      <div className="ticker"><Glyph name="crossed-swords"/><strong>{s.rest?'Acampamento · '+s.rest+' s':s.last}</strong>
       <select aria-label="Efeitos de combate" value={mode} onChange={e=>setMode(e.target.value as Mode)}>
        {['Completo','Compacto','Econômico','Reduzido'].map(m=><option key={m}>{m}</option>)}
       </select>
      </div>
    </section>
    <div className="rates panel" title={'Estimativas da janela atual de combate · '+(metrics?.span??0)+'s'}>
     {['DPS','Ouro/h','XP/h','Abates','Box'].map((label,i)=><div key={label}><small>{label}</small>
       <b>{[fmt(metrics?.dps??0),fmt(metrics?.gold??0),fmt(metrics?.xp??0),fmt(s.kills),g.heroes.length+'/'+g.capacity][i]}</b></div>)}
    </div>
    <div className="panel line wrap supplies">
      <div><Glyph name="droplet"/> {c.potions[s.potion]} <b>× {s.potions[s.potion]}</b>
        <small>Auto · {s.threshold?s.threshold+'%':'Desligada'} · Recarga {s.cooldown}s</small>
        <Meter value={b.cooldown-s.cooldown} max={b.cooldown}/></div>
      <div><Glyph name="orb"/> {c.orbs[s.orb]} <b>× {s.orbs[s.orb]}</b>
        <small>{metrics?.drops??0} capturas em {metrics?.attempts??metrics?.orbs??0} tentativas · {metrics?.span??0}s</small></div>
      <button className="primary" onClick={()=>go('Alquimia')}>Reabastecer</button>
    </div>
    {(!s.potions[s.potion]||!s.orbs[s.orb]||g.heroes.length>=g.capacity)&&<div role="alert">
      {!s.potions[s.potion]&&'Sem poções. '}{!s.orbs[s.orb]&&'Sem orbes. '}{g.heroes.length>=g.capacity&&'Box cheia.'}</div>}
''' +s[j:]
a=s.index('    <div className="line panel wrap"><div>{c.potions')
s=s[:a]+s[s.index('    <div className="panel stack"><Details',a):]
s=s.replace('metrics?.attempts??metrics?.orbs','metrics?.orbs')
s=s.replace('<section key={z.id} className="panel stack"><h3>', '''<section key={z.id} className="panel stack"><div className="mapArt" style={{backgroundPositionY:-80*z.id}}/><h3>''')
s=s.replace("  const [order,sort]", """  const grid=useRef<HTMLDivElement>(null)
  const [columns,setColumns]=useState(4)
  const [scroll,setScroll]=useState(0)
  const [selected,choose]=useState<number>()
  useEffect(()=>{
    const elem=grid.current!
    const observer=new ResizeObserver(()=>setColumns(Math.max(2,Math.floor(elem.clientWidth/104))))
    observer.observe(elem)
    return ()=>observer.disconnect()
  },[])
  const [order,sort]""")
s=s.replace('  return <div className="stack"><h3>{g.heroes.length}', '''  const start=Math.max(0,Math.floor(scroll/112)-1)*columns
  const picked=results.find(v=>v.id===selected)??results[0]
  return <div className="stack"><h3>{g.heroes.length}''')
s=s.replace('    <div className="collection">{results.map(({id,version,data,position,locked,listed,hp})=>{','''    <div className="boxLayout">
    <div ref={grid} className="boxWindow" onScroll={e=>setScroll(e.currentTarget.scrollTop)}>
      <div style={{height:Math.ceil(results.length/columns)*112}}>
       <div className="boxGrid" style={{gridTemplateColumns:'repeat('+columns+',minmax(0,1fr))',paddingTop:start/columns*112}}>
        {results.slice(start,start+columns*7).map(({id,data,locked,position})=>
         <button key={id} title={data.name} aria-pressed={picked?.id===id} onClick={()=>choose(id)}>
           <small style={{color:c.rarityColors[data.rarity]}}>P{data.p} {data.shiny?'✦':''} {locked?'◆':position!==null?'⚔':''}</small>
           <Avatar {...data}/><span>{data.name}</span><b>{data.score.toFixed(2)}</b>
         </button>)}
       </div>
      </div>
    </div>
    {!picked&&<p>Nenhum herói encontrado.</p>}
    {(picked?[picked]:[]).map(({id,version,data,position,locked,listed,hp})=>{''')
s=s.replace('    {eligible.map','''    <div className="altar" aria-label="Reservas selecionadas">
      <b>{ids.length} / {t.count}</b>
      {Array.from({length:t.count},(_,i)=>{
        const selected=eligible.find(e=>e.id===ids[i])
        const a=i*2*Math.PI/t.count
        return <span key={i} style={{left:100+Math.round(95*Math.sin(a)),top:100-Math.round(95*Math.cos(a))}}>
          {selected?<Avatar {...selected.data}/>:i+1}
        </span>
      })}
    </div>
    <small>Após o ritual · até {new Date(Math.min(Date.now()+t.maxHours*3600000,Math.max(Date.now(),g.state.templeUntil)+t.hours*3600000)).toLocaleTimeString('pt-BR')}</small>
    {eligible.map''').replace('aria-pressed={ids.includes(id)}','disabled={ids.length>=t.count&&!ids.includes(id)} aria-pressed={ids.includes(id)}')
p.write_text(s)
p=Path('client/main.tsx')
s=p.read_text().replace('import \'./realm.css\'\n','').replace('<span className="eyebrow">{c.zones[s.zone].name} · Nv. {s.level}</span><h1>{page}</h1>', '''<span className="eyebrow">{page} · Nível {s.level}</span><h1>{page==='Combate'?c.zones[s.zone].name:page}</h1>''')
s=s.replace('<Meter value={t.game.nextXp?', '''<span>Nv. {s.level} · {t.game.nextXp?fmt(s.xp)+' / '+fmt(t.game.nextXp)+' XP':'Nível máximo'}</span><Meter value={t.game.nextXp?''')
p.write_text(s)
p=Path('tests/phase2-client.test.ts')
s=p.read_text()
s=s[:s.index("it('troca")]+'''it('separa as 93 células normais e astrais',()=>{
  const markup=new Set<string>()
  for(let species=-1;species<92;species++)for(const shiny of [true,false])
    markup.add(renderToStaticMarkup(createElement(Avatar,{species,shiny})))
  expect(markup.size).toBe(186)
})

'''+s[s.index("it('mostra"):]
s=s[:s.index("  for(const h of heroes)")]+"""  expect(heroes).toHaveLength(44)
})
"""
p.write_text(s)
