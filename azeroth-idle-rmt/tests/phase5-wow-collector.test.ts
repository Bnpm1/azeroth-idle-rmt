import {randomUUID} from 'node:crypto'
import {afterEach,beforeEach,expect,it,vi} from 'vitest'
import {openDB,type DB} from '../server/db'
import {awardXP,initial,required,b,c,band,roll,score,shinyChance,soul,stats,type Hunt} from '../server/combat'
import {addHero,roster} from '../server/world'
import {play} from '../server/game'
import {economy} from '../server/economy'
import {move,wallet} from '../server/ledger'
import {offers} from '../server/auctions'
import {reconcile} from '../server/reconcile'

let db:DB,now:number
const cmd=(x:object)=>play(db,1,x)
const tick=(seconds=1)=>{now+=seconds*1000;return cmd({type:'tick'})}
const send=(user:number,x:object)=>economy(db,user,{key:randomUUID(),...x})
const perfect={p:5,purity:100,ivs:[31,31,31,31],nature:13}
const grant=()=>addHero(db,1,soul(90,true,perfect))
function fixture(changes:Partial<Hunt>,hp:number){
  const {state}=cmd({type:'state'})
  db.prepare('UPDATE hunts SET state=? WHERE user=1').run(JSON.stringify({...state,...changes}))
  db.prepare('UPDATE heroes SET hp=? WHERE user=1 AND position=0').run(hp)
}
beforeEach(()=>{
  now=1750000000000
  vi.spyOn(Date,'now').mockImplementation(()=>now)
  db=openDB()
  db.transaction(()=>{
    for(let user=1;user<=3;user++){
      db.prepare("INSERT INTO users(email,hash,last_ms) VALUES(?,'test',?)").run('account'+user,now)
      db.prepare('INSERT INTO wallets(user) VALUES(?)').run(user)
      move(db,user,{gold:50000,credits:1000},'fixture',user)
    }
  }).immediate()
  cmd({type:'state'})
})
afterEach(()=>{db.close();vi.restoreAllMocks()})

it('cobre 92 espécies locais e restringe as seis raridades por nível',()=>{
  expect(c.rarities.map((_,i)=>c.heroes.filter(h=>h.rarity===i).length)).toEqual([20,18,16,14,12,12])
  const ids=new Set<number>()
  for(const z of c.zones){
    expect(z.spawnTable.length).toBeGreaterThan(0)
    for(const {hero,weight} of z.spawnTable){
      const h=c.heroes[hero]
      expect(h.id).toBe(hero)
      expect(weight).toBeGreaterThan(0)
      expect(h.normalPalette).not.toEqual(h.shinyPalette)
      expect(z.min).toBeGreaterThanOrEqual([1,1,1,50,68,76][h.rarity])
      if(z.min<=20)expect(h.rarity).toBeLessThan(3)
      ids.add(hero)
    }
  }
  expect(ids.size).toBe(92)
  expect(()=>cmd({type:'map',zone:15})).toThrow('bloqueada')
})
it('protege o recruta, limita a formação e recusa criação e captura pelo cliente',async()=>{
  const team=roster(db,1)
  expect(team).toHaveLength(1)
  expect(team[0].data).toMatchObject({p:1,score:3.5})
  expect(()=>cmd({type:'create'})).toThrow()
  expect(()=>cmd({type:'capture'})).toThrow()
  const ids=Array.from({length:6},grant)
  expect(()=>cmd({type:'team',ids:[1,...ids]})).toThrow()
  expect(()=>cmd({type:'team',ids:[1,1]})).toThrow()
  cmd({type:'team',ids})
  const starter=roster(db,1).find(h=>h.id===1)!
  await expect(send(1,{action:'list',item:1,version:starter.version,currency:'credits',price:100})).rejects.toThrow()
})
it('aplica as probabilidades, faixas e limites da nota e da variante astral',()=>{
  expect(b.awakening.map(x=>x.probability)).toEqual([.5,.3,.16,.039,.001])
  expect(b.awakening.reduce((n,x)=>n+x.probability,0)).toBeCloseTo(1)
  expect(b.awakening.map(x=>x.growth)).toEqual([1,1.08,1.18,1.33,1.55])
  expect(b.purityWeights[5]).toBeLessThan(.8)
  expect([0,24.9,25,50,70,85,96,100].map(band)).toEqual([0,0,1,2,3,4,5,5])
  expect(c.natures).toHaveLength(16)
  expect(b.sovereign).toBe(.02)
  expect(shinyChance(false,1)).toBe(1/16384)
  expect(shinyChance(true,1000)).toBe(2/16384)
  expect(score({p:1,purity:0,ivs:[0,0,0,0],nature:10})).toBe(0)
  expect(score(perfect)).toBe(10)
  for(const change of [{p:4},{purity:95.9},{ivs:[25,25,25,25]},{nature:1}])
    expect(score({...perfect,...change})).toBeLessThan(9.8)
  expect(score({p:3,purity:80,ivs:[22,22,22,22],nature:0})).toBe(7.25)
  for(let i=0;i<500;i++){
    const d=roll()
    expect(d.ivs.every(v=>v>=0&&v<=31)).toBe(true)
    expect(score(d)).toBeGreaterThanOrEqual(0)
    expect(score(d)).toBeLessThanOrEqual(10)
  }
  const normal=stats(soul(50,false,perfect),80),astral=stats(soul(50,true,perfect),80)
  normal.forEach((v,i)=>expect(Math.abs(astral[i]-v*1.15)).toBeLessThan(1.1))
})
it('cobra uma compra uma vez e respeita a recarga compartilhada de três ticks',()=>{
  const buy={type:'supply',kind:'potions',tier:0,quantity:2,key:randomUUID()}
  cmd(buy);cmd(buy)
  expect(wallet(db,1).gold).toBe(50000-2*b.potions[0].cost)
  fixture({threshold:70,enemy:{hp:1000,max:1000,damage:28,species:0,shiny:false}},60)
  expect(tick().progress.potions).toBe(1)
  expect(tick(2).progress.potions).toBe(0)
  expect(tick().progress.potions).toBe(1)
  expect(reconcile(db).ok).toBe(true)
})
it('só consome orbe e gera um indivíduo após o golpe fatal',()=>{
  fixture({orb:3,orbs:[0,0,0,1],enemy:{hp:30,max:30,damage:5,species:0,shiny:true}},100)
  const first=tick()
  expect(first.state.enemy!.hp).toBeGreaterThan(0)
  expect(first.state.orbs[3]).toBe(1)
  expect(first.heroes).toHaveLength(1)
  const end=tick()
  expect(end.progress).toMatchObject({kills:1,attempts:1,drops:1})
  expect(end.state.orbs[3]).toBe(0)
  expect(cmd({type:'state'}).heroes[1].data).toMatchObject({species:0,shiny:true})
  expect(end.heroes[0].hp).toBeLessThan(first.heroes[0].hp)
})
it('recolhe a equipe abatida no endgame e impede retorno antecipado',()=>{
  fixture({zone:15,level:80,potions:[0,0,0,0,0,0]},10)
  expect(tick().progress).toMatchObject({wipes:1,kills:0,attempts:0})
  expect(()=>cmd({type:'map',zone:0})).toThrow()
  expect(tick(b.respawn-1).heroes[0].hp).toBe(0)
  const recovered=tick()
  expect(recovered.heroes[0].hp).toBe(recovered.heroes[0].stats[0])
})
it('reverte o ritual por nota baixa, duplicação, bloqueio ou custódia',async()=>{
  const ids=Array.from({length:9},grant)
  const low=addHero(db,1,soul(0,false,{...perfect,p:1}))
  const ritual=(id:number)=>cmd({type:'sacrifice',ids:[...ids,id]})
  expect(()=>ritual(low)).toThrow('nota')
  expect(()=>ritual(ids[0])).toThrow()
  const id=grant()
  cmd({type:'lock',id,version:0,locked:true})
  expect(()=>ritual(id)).toThrow()
  cmd({type:'lock',id,version:1,locked:false})
  await send(1,{action:'list',item:id,version:2,currency:'gold',price:50})
  expect(()=>ritual(id)).toThrow()
  expect(roster(db,1)).toHaveLength(12)
  expect(wallet(db,1).gold).toBe(50000)
})
it('estende o bônus até 12h e aplica 35% de XP ao abate',()=>{
  const ritual=()=>cmd({type:'sacrifice',ids:Array.from({length:10},grant)})
  for(let i=1;i<=3;i++)expect(ritual().state.templeUntil).toBe(now+i*14400000)
  expect(()=>ritual()).toThrow('Limite')
  expect(wallet(db,1).gold).toBe(50000-3*b.temple.fee)
  fixture({enemy:{hp:1,max:1,species:1,damage:2,shiny:false}},120)
  expect(tick().progress.gainedXP).toBe(Math.round((b.xpKill[0]+b.xpKill[1])*1.35))
  expect(reconcile(db).ok).toBe(true)
})
it('filtra e transfere uma única vez sob compras RMT concorrentes',async()=>{
  const item=grant()
  await send(1,{action:'list',item,currency:'credits',version:0,price:100,buyout:100})
  const [a]=offers(db,{rarity:5,p:5,minScore:7,minIV:31,minTotal:124,nature:13,band:5,shiny:true})
  expect(offers(db,{band:3})).toHaveLength(0)
  const results=await Promise.allSettled([2,3].map(user=>send(user,{action:'buy',id:a.id,version:0})))
  expect(results.filter(x=>x.status==='fulfilled')).toHaveLength(1)
  expect([...roster(db,2),...roster(db,3)].filter(h=>h.id===item).map(h=>h.data)).toEqual([a.data])
  expect(wallet(db,1).escrow).toBe(88)
  expect(db.prepare('SELECT until FROM holds').pluck().get()).toBe(now+86400000)
  expect(reconcile(db).ok).toBe(true)
})

it('alcança o nível 80 com capturas locais e viagens autorizadas',()=>{
  cmd({type:'supply',kind:'orbs',tier:0,quantity:100,key:randomUUID()})
  tick(21600)
  const first=cmd({type:'state'})
  expect(first.state.level).toBe(10)
  expect(first.heroes.length).toBeGreaterThanOrEqual(6)
  function leaveCamp(){
    const {state}=cmd({type:'state'})
    if(state.rest)tick(state.rest)
  }
  leaveCamp()
  cmd({type:'team',ids:first.heroes.slice(0,6).map(h=>h.id)})
  for(const zone of [2,4,6,7,8,10,11,12,15]){
    leaveCamp()
    cmd({type:'map',zone})
    let frame=tick(21600)
    for(let i=1;i<=80&&frame.state.level<c.zones[zone].max;i++)frame=tick(21600)
    expect(frame.state.level,c.zones[zone].name).toBe(c.zones[zone].max)
  }
  expect(reconcile(db).ok).toBe(true)
},60000)

it('reserva orbes para a raridade escolhida e prioriza encontros astrais',()=>{
  const config={type:'auto',threshold:25,potion:0,orb:3,minRarity:5}
  cmd(config)
  const enemy={hp:1,max:1,damage:2,species:0,shiny:false}
  fixture({orbs:[0,0,0,1],enemy},100)
  expect(tick().state.orbs[3]).toBe(1)
  fixture({enemy:{...enemy,shiny:true}},100)
  expect(tick().progress).toMatchObject({drops:1,attempts:1})
  expect(()=>cmd({...config,minRarity:6})).toThrow()
})

it('reverte o consumo dos dez heróis quando a carteira não cobre a taxa',()=>{
  const ids=Array.from({length:b.temple.count},grant)
  db.transaction(()=>move(db,1,{gold:-50000},'fixture',1)).immediate()
  expect(()=>cmd({type:'sacrifice',ids})).toThrow('Saldo')
  expect(roster(db,1).map(h=>h.id)).toEqual([1,...ids])
  expect(cmd({type:'state'}).state.templeUntil).toBe(0)
  expect(reconcile(db).ok).toBe(true)
})

it('preserva a curva crescente e a virada UTC sem perder o bônus do Templo',()=>{
  for(let level=2;level<b.levelCap;level++)expect(required(level)).toBeGreaterThan(required(level-1))
  const state=initial(),midnight=86400000
  state.level=b.progression.fatigueLevel
  state.zone=10
  state.xpDay=0
  state.dailyKills=b.progression.fullKills-1
  const base=b.xpKill[0]+b.xpKill[1]*state.level
  expect(awardXP(state,[],midnight-3000)).toBe(base)
  expect(awardXP(state,[],midnight-2000)).toBe(base)
  state.dailyKills=b.progression.fullKills+b.progression.taperKills-1
  expect(awardXP(state,[],midnight-1500)).toBe(Math.round(base*b.progression.tail))
  state.templeUntil=midnight+1000
  expect(awardXP(state,[],midnight-1000)).toBe(Math.round(base*b.progression.tail*1.35))
  expect(awardXP(state,[],midnight)).toBe(Math.round(base*1.35))
  expect(state.dailyKills).toBe(1)
  expect(awardXP(state,[],midnight+1000)).toBe(base)
})

it('não consome reservas nem ouro por XP no nível máximo',()=>{
  const ids=Array.from({length:b.temple.count},grant)
  fixture({zone:15,level:80},100)
  expect(()=>cmd({type:'sacrifice',ids})).toThrow('Nível máximo')
  expect(roster(db,1)).toHaveLength(11)
  expect(wallet(db,1).gold).toBe(50000)
})

it('persiste o limite diário e preserva ouro e abates com XP reduzido',()=>{
  const level=b.progression.fatigueLevel
  const midpoint=b.progression.fullKills+b.progression.taperKills/2
  const enemy={species:62,hp:1,max:1,damage:10,shiny:false}
  fixture({zone:10,level,enemy,xpDay:Math.floor(now/86400000),dailyKills:midpoint-1},500)
  const first=tick()
  fixture({enemy},500)
  const second=tick()
  const base=b.xpKill[0]+level*b.xpKill[1]
  expect(first.progress.gainedXP).toBe(Math.round(base*0.525))
  expect(second.progress.gainedXP).toBe(Math.round(base*(0.525-0.95/b.progression.taperKills)))
  expect(second.state.dailyKills).toBe(midpoint+1)
  expect(second.progress.gold).toBe(first.progress.gold)
  expect(second.state.kills).toBe(2)
  expect(reconcile(db).ok).toBe(true)
})

it('reduz a XP linearmente sem saltos e aplica o Templo antes de arredondar',()=>{
  const state=initial()
  Object.assign(state,{level:60,zone:10,xpDay:0,dailyKills:9899})
  const base=b.xpKill[0]+60*b.xpKill[1]
  for(let offset=0;offset<=801;offset++){
    state.templeUntil=offset%2?2000:0
    const factor=Math.max(0.05,1-0.95*offset/800)
    expect(awardXP(state,[],1000)).toBe(Math.round(base*factor*(offset%2?1.35:1)))
  }
})

it('mantém os personagens enviados nas zonas e raridades correspondentes',()=>{
  const locations=[
    ['Hogger','Floresta de Elwynn',2,'hogger'],
    ['Edwin VanCleef','Minas Mortas',2,'edwin_vancleef'],
    ['Renault Mograine','Monastério Escarlate',2,'r_mograine'],
    ['Chen Malte do Trovão','Tanaris',2,'chen'],
    ['Darion Mograine','Terras Pestilentas',3,'mograine'],
    ['Jaina Proudmoore','Dalaran',4,'jaina'],
    ['Illidan Tempesfúria','Templo Negro',5,'illidan'],
    ['Arthas (O Lich Rei)','Coroa de Gelo',5,'lich_rei']
  ] as const
  expect(new Set(c.heroes.map(h=>h.name)).size).toBe(92)
  expect(new Set(c.heroes.map(h=>h.nameEn)).size).toBe(92)
  expect(new Set(c.heroes.map(h=>h.npcId)).size).toBe(92)
  expect(c.heroes.every(h=>Number.isInteger(h.npcId)&&h.npcId>0&&(h.sprite||h.name===h.nameEn))).toBe(true)
  expect(c.heroes.filter(h=>h.sprite)).toHaveLength(44)
  expect(c.heroes[46]).toMatchObject({nameEn:'Chen Stormstout',npcId:56133})
  expect(c.zones.filter(z=>z.spawnTable.some(t=>t.hero===46)).map(z=>z.name)).toEqual(['Tanaris'])
  expect(c.heroes[51].npcId).toBe(20358)
  expect(c.heroes[55].npcId).toBe(29228)
  for(const [name,zone,rarity,sprite] of locations){
    const h=c.heroes.find(h=>h.name===name)!
    expect(h).toMatchObject({rarity,sprite})
    expect(c.zones.find(z=>z.name===zone)?.spawnTable.some(t=>t.hero===h.id)).toBe(true)
  }
})

it('resolve o nome de capturas antigas na Box e no mercado sem regravar a alma',async()=>{
  const data={...soul(77,true,perfect),name:'Nome anterior'}
  const item=addHero(db,1,data)
  const current={...data,name:'Jaina Proudmoore'}
  expect(roster(db,1).find(h=>h.id===item)?.data).toEqual(current)
  await send(1,{action:'list',item,currency:'credits',version:0,price:100,buyout:100})
  expect(offers(db).find(o=>o.item===item)?.data).toEqual(current)
  expect(db.prepare('SELECT data FROM heroes WHERE id=?').pluck().get(item)).toBe(JSON.stringify(data))
})

it('preserva o alvo abatido no primeiro tick sem repetir efeitos no progresso offline',()=>{
  const enemy={species:1,hp:1,max:1,damage:1,shiny:false}
  fixture({enemy},90)
  const frame=tick()
  expect(frame.progress.beat).toMatchObject({enemy,dealt:1,received:1})
  expect(frame.state.enemy).toBeNull()
  expect(tick(60).progress.beat).toBeNull()
})

it('relata a captura e o custo de reposição sem descontar ouro outra vez',()=>{
  fixture({enemy:{species:0,shiny:true,hp:1,max:1,damage:1},threshold:70,
    potion:0,potions:[1,0,0,0,0,0],orb:3,orbs:[0,0,0,1]},20)
  const before=wallet(db,1).gold
  const {progress,wallet:after}=tick()
  expect(progress).toMatchObject({drops:1,potions:1,attempts:1,spent:b.potions[0].cost+b.orbs[3].cost})
  expect(progress.highlights).toEqual([roster(db,1).find(h=>h.data.shiny)!.data])
  expect(progress.highlightIds).toEqual([roster(db,1).find(h=>h.data.shiny)!.id])
  expect(after.gold).toBe(before+progress.gold)
})
