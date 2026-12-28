import {randomUUID} from 'node:crypto'
import {afterEach,beforeEach,expect,it,vi} from 'vitest'
import {openDB,type DB} from '../server/db'
import {initial,b,c,stats,soul} from '../server/combat'
import {play} from '../server/game'
import {addHero,roster} from '../server/world'
import {wallet,move,day} from '../server/ledger'
import {reconcile} from '../server/reconcile'
import {offers,trade} from '../server/auctions'
import {fortress,prestigeCost,rollMount,rules as r,strike,titleIndex} from '../shared/legacy'

let db:DB,now:number
const state=(user=1)=>play(db,user,{type:'state'})
const command=(order:object,price=0,user=1,key:string=randomUUID())=>play(db,user,{type:'legacy',key,price,order})
const gold=(user=1)=>wallet(db,user).gold
function set(user:number,patch:object){
  const s=state(user).state
  db.prepare('UPDATE hunts SET state=? WHERE user=?').run(JSON.stringify({...s,...patch}),user)
}
beforeEach(()=>{
  now=1750000000000
  vi.spyOn(Date,'now').mockImplementation(()=>now)
  db=openDB()
  db.transaction(()=>{
    for(let user=1;user<=3;user++){
      db.prepare("INSERT INTO users(email,hash,last_ms) VALUES(?,'test',?)").run('u'+user,now)
      db.prepare('INSERT INTO wallets(user) VALUES(?)').run(user)
      move(db,user,{gold:150000000},'fixture',1)
      set(user,{auto:false,level:80,zone:22})
    }
  }).immediate()
})
afterEach(()=>{db.close();vi.restoreAllMocks()})

it('migra estados antigos e cobra uma vez por expansão mesmo com repetição e preço adulterado',()=>{
  set(1,{legacy:undefined})
  const before=gold(),key=randomUUID(),order={kind:'expand',rank:0}
  expect(()=>command(order,1)).toThrow('Valor')
  expect(state().capacity).toBe(b.economy.bag)
  command(order,r.boxCosts[0],1,key)
  expect(command(order,r.boxCosts[0],1,key).capacity).toBe(b.economy.bag+r.boxSlots)
  expect(gold()).toBe(before-r.boxCosts[0])
  expect(()=>command({...order,rank:1},r.boxCosts[1],1,key)).toThrow('Chave')
  expect(()=>command(order,r.boxCosts[0])).toThrow('Capacidade')
  expect(reconcile(db).ok).toBe(true)
})

it('concede XP no nível máximo, conta abates offline, exige vínculo individual e mantém a genética',()=>{
  const h=state().heroes[0]
  const order={kind:'bond',id:h.id,version:h.version}
  expect(()=>command(order,r.bondCosts[0])).toThrow('abates')
  db.prepare('UPDATE heroes SET battles=? WHERE id=?').run(r.bondKills-1,h.id)
  set(1,{auto:true,enemy:{hp:1,max:1,damage:1,species:90,shiny:false}})
  now+=1000
  const next=command(order,r.bondCosts[0])
  expect(next.state.legacy.xp).toBe(1)
  expect(next.heroes[0]).toMatchObject({data:h.data,bond:1,battles:r.bondKills,stats:stats(h.data,80,1)})
  expect(stats(h.data,80,10)[0]).toBeGreaterThan(h.stats[0])
  expect(()=>command(order,r.bondCosts[0])).toThrow()
  expect(()=>command({...order,id:state(2).heroes[0].id},r.bondCosts[0])).toThrow()
})

it('preserva vínculo no cancelamento e apaga na venda real',()=>{
  const item=addHero(db,1,soul(20))
  db.prepare('UPDATE heroes SET bond=3,battles=35000 WHERE id=?').run(item)
  const list=()=>{
    const version=roster(db,1).find(h=>h.id===item)!.version
    db.transaction(()=>trade(db,1,{action:'list',item,version,currency:'gold',price:100,buyout:100},now)).immediate()
    return offers(db)[0]
  }
  const a=list()
  db.transaction(()=>trade(db,1,{action:'cancel',id:a.id,version:a.version},now)).immediate()
  expect(roster(db,1).find(h=>h.id===item)?.bond).toBe(3)
  const sale=list()
  db.transaction(()=>trade(db,2,{action:'buy',id:sale.id,version:sale.version},now)).immediate()
  expect(roster(db,2).find(h=>h.id===item)).toMatchObject({bond:0,battles:0})
  expect(reconcile(db).ok).toBe(true)
})

it('aplica patamares de prestígio até 200 e mantém o excedente de XP',()=>{
  expect(()=>command({kind:'prestige',rank:0},100000)).toThrow()
  set(1,{legacy:{...initial().legacy,prestige:9,xp:r.prestigeXP+12}})
  const g=command({kind:'prestige',rank:9},100000)
  expect(g.state.legacy).toMatchObject({prestige:10,xp:12})
  expect(titleIndex(10)).toBe(0)
  expect(prestigeCost(10)).toBe(250000)
  expect(prestigeCost(199)).toBe(5000000)
  expect(prestigeCost(200)).toBeUndefined()
})

it('sorteia as sete montarias sem repetir e exige dez fragmentos',()=>{
  expect(r.mountWeights.reduce((n,w)=>n+w,0)).toBe(100)
  for(let i=0;i<c.mounts.length;i++){
    const pos=r.mountWeights.slice(0,i).reduce((n,w)=>n+w,0)
    expect(rollMount([],()=>pos)).toBe(i)
  }
  expect(()=>command({kind:'roll'})).toThrow('Fragmentos')
  expect(()=>command({kind:'equip',id:0})).toThrow('adquirida')
  const g=command({kind:'buyMount',id:0},r.mountPrices[0])
  expect(()=>command({kind:'buyMount',id:0},r.mountPrices[0])).toThrow()
  expect(command({kind:'equip',id:0}).state.legacy.equipped).toBe(0)
  set(1,{legacy:{...g.state.legacy,mounts:[0,1,2,3,4,5],fragments:20}})
  const key=randomUUID()
  command({kind:'roll'},0,1,key)
  expect(command({kind:'roll'},0,1,key).state.legacy).toMatchObject({fragments:10,mounts:[0,1,2,3,4,5,6]})
  expect(()=>command({kind:'roll'})).toThrow()
  expect(state().state.legacy.fragments).toBe(10)
})

it('constrói a fortaleza, transfere liderança e mantém contribuições sem saque',()=>{
  const create={kind:'create',name:'Torres'}
  const id=command(create,r.guildCost).community.guild!.id
  expect(()=>command(create,r.guildCost,2)).toThrow('Nome')
  command({kind:'join',id},0,2)
  const before=gold(2)
  const join=command({kind:'donate',amount:r.fortress[0],id},r.fortress[0],2)
  expect(fortress(join.community.guild!.gold).level).toBe(1)
  expect(gold(2)).toBe(before-r.fortress[0])
  expect(()=>command({kind:'donate',amount:100,id},100,3)).toThrow()
  command({kind:'leave',id})
  expect(state(2).community.guild!.leader).toBe(2)
  command({kind:'leave',id},0,2)
  expect(gold(2)).toBe(before-r.fortress[0])
  expect(reconcile(db).ok).toBe(true)
})

it('compartilha dano mundial, isola raide e limita entradas por conta e dia UTC',()=>{
  const fight=(mode:number,entry:number)=>({kind:'fight',mode,entry,day:Math.floor(now/day)})
  expect(()=>command(fight(1,0))).toThrow('guilda')
  const id=command({kind:'create',name:'Guardiões'},r.guildCost).community.guild!.id
  command({kind:'join',id},0,2)
  const raid=command(fight(1,0))
  expect(state(2).community.targets[1]!.remaining).toBe(raid.community.targets[1]!.remaining)
  expect(state(3).community.targets[1]).toBeNull()
  const before=gold()
  const first=command(fight(0,0))
  expect(state(3).community.targets[0]!.remaining).toBe(first.community.targets[0]!.remaining)
  expect(()=>command(fight(0,0))).toThrow('Entrada')
  expect(()=>command(fight(0,1),0)).toThrow('Valor')
  for(let i=1;i<r.entry.length;i++)command(fight(0,i),r.entry[i])
  expect(()=>command(fight(0,r.entry.length))).toThrow('Entrada')
  expect(gold()).toBe(before-r.entry.reduce((a,x)=>a+x,0))
  const stale=fight(0,0)
  now+=day
  expect(()=>command(stale)).toThrow('UTC')
  expect(command(fight(0,0)).community.targets[0]!.entries).toBe(1)
  expect(reconcile(db).ok).toBe(true)
})

it('calcula dano e fragmentos na fronteira de probabilidade',()=>{
  const team=state().heroes
  for(const [mode,target] of r.targets.entries()){
    const hit=strike(team,mode,0,()=>target.drop-1)
    expect(hit.drop).toBe(1)
    expect(strike(team,mode,0,()=>target.drop).drop).toBe(0)
    if(mode)expect(strike(team,mode,1,()=>0).damage).toBeGreaterThan(hit.damage)
  }
})

it('migra a oficina, personaliza a montaria e protege as compras contra duplicação',()=>{
  const l=state().state.legacy
  set(1,{legacy:{...l,workshop:undefined,mounts:[0],fragments:29}})
  const order={kind:'astralMount',id:0,revision:0},key=randomUUID()
  const before=gold()
  expect(()=>command({...order,id:1},r.workshop.astralMount.gold)).toThrow('adquirida')
  expect(()=>command(order,1)).toThrow('Valor')
  expect(state().state.legacy.fragments).toBe(29)
  command(order,r.workshop.astralMount.gold,1,key)
  command(order,r.workshop.astralMount.gold,1,key)
  expect(gold()).toBe(before-r.workshop.astralMount.gold)
  expect(()=>command(order,r.workshop.astralMount.gold)).toThrow('desatualizada')
  expect(()=>command({...order,revision:1},r.workshop.astralMount.gold)).toThrow('adquirida')
  command({kind:'armor',id:0,revision:1},r.workshop.armor.gold)
  command({kind:'toggleAstral',id:0,revision:2})
  const final=command({kind:'renown',id:0,revision:3},r.workshop.renown.gold)
  expect(final.state.legacy.fragments).toBe(0)
  expect(final.state.legacy.workshop.styles[0]).toMatchObject({armor:true,astralMount:true,hideAstral:true,renown:1})
  expect(()=>command({kind:'forge',revision:4},r.workshop.forge.gold)).toThrow('Fragmentos')
  expect(reconcile(db).ok).toBe(true)
})

it('forja moedas, compra um rastro uma vez e permite alternar sem pagar de novo',()=>{
  set(1,{legacy:{...initial().legacy,fragments:10}})
  const trail={kind:'trail',id:1,revision:0}
  expect(()=>command(trail)).toThrow('Moedas')
  for(let revision=0;revision<2;revision++)command({kind:'forge',revision},r.workshop.forge.gold)
  expect(()=>command({...trail,id:999,revision:2})).toThrow('inválido')
  for(let revision=2;revision<5;revision++)command({...trail,revision})
  expect(state().state.legacy.workshop).toMatchObject({coins:1,trails:[1],trail:1})
  expect(state().state.legacy.fragments).toBe(0)
})

it('compartilha a expedição semanal, reverte preço inválido e bloqueia nova entrada ao mudar de guilda',()=>{
  for(const i of [1,2])set(i,{legacy:{...initial().legacy,fragments:10}})
  const fee=r.workshop.expedition.gold,week=state().community.week
  const id=command({kind:'create',name:'Norte'},r.guildCost).community.guild!.id
  const order={kind:'expedition',id,week,revision:0}
  expect(()=>command(order,fee,2)).toThrow('Guilda')
  command({kind:'join',id},0,2)
  expect(()=>command(order,fee-1)).toThrow('Valor')
  expect(state().community.weekly).toEqual([])
  const res=command(order,fee)
  expect(res.state.legacy.workshop.coins).toBe(r.expeditionCoins)
  expect(res.state.legacy.receipt!.damage).toBeGreaterThan(0)
  command(order,fee,2)
  expect(state().community.weekly).toHaveLength(2)
  command({kind:'leave',id})
  const next=command({kind:'create',name:'Sul'},r.guildCost).community.guild!.id
  const retry={...order,id:next,revision:1}
  expect(()=>command(retry,fee)).toThrow('já realizada')
  expect(state().community.weekly).toEqual([])
  now+=7*day
  expect(()=>command(retry,fee)).toThrow('semana')
  expect(command({...retry,week:week+1},fee).state.legacy.fragments).toBe(2)
  expect(reconcile(db).ok).toBe(true)
})

it('recicla o excedente de fragmentos sem permitir o desconto na receita comum',()=>{
  set(1,{legacy:{...initial().legacy,fragments:12}})
  const before=gold(),key=randomUUID()
  const order={kind:'forge',revision:0,recycle:true}
  expect(()=>command({...order,recycle:false},r.recycle.gold)).toThrow('Valor')
  const result=command(order,r.recycle.gold,1,key)
  expect(result.state.legacy).toMatchObject({fragments:0,workshop:{coins:r.forgeCoins}})
  command(order,r.recycle.gold,1,key)
  expect(gold()).toBe(before-r.recycle.gold)
  expect(()=>command({...order,revision:1},r.recycle.gold)).toThrow('Fragmentos')
  expect(reconcile(db).ok).toBe(true)
})
