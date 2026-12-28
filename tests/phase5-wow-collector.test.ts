import {randomUUID} from 'node:crypto'
import {afterEach,beforeEach,expect,it,vi} from 'vitest'
import {openDB,type DB} from '../server/db'
import {awardXP,killGold,initial,required,b,c,band,roll,grade,readSoul,score,shinyChance,soul,stats,type Hunt} from '../server/combat'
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
const offering=()=>addHero(db,1,soul(90,false,perfect))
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
  const ids=Array.from({length:5},grant)
  expect(()=>cmd({type:'team',ids:[1,...ids]})).toThrow()
  expect(()=>cmd({type:'team',ids:[1,1]})).toThrow()
  cmd({type:'team',ids})
  expect(roster(db,1,true)).toHaveLength(5)
  const starter=roster(db,1).find(h=>h.id===1)!
  await expect(send(1,{action:'list',item:1,version:starter.version,currency:'credits',price:100})).rejects.toThrow()
})
it('aplica as probabilidades, faixas e limites da nota e da variante astral',()=>{
  expect(b.awakening.map(x=>x.probability)).toEqual([.5,.3,.16,.0391,.0009])
  expect(b.awakening.reduce((n,x)=>n+x.probability,0)).toBeCloseTo(1)
  expect(b.awakening.map(x=>x.growth)).toEqual([1,1.08,1.18,1.33,1.55])
  expect(b.purityWeights[5]).toBeLessThan(.8)
  expect([0,24.9,25,50,70,85,96,100].map(band)).toEqual([0,0,1,2,3,4,5,5])
  expect(c.natures).toHaveLength(16)
  expect(b.sovereign).toBe(.02)
  expect(shinyChance(false,1)).toBe(1/180000)
  expect(shinyChance(true,1)).toBeCloseTo(1/144000,14)
  expect(shinyChance(true,1000)).toBe(2/180000)
  expect(score({p:1,purity:0,ivs:[0,0,0,0],nature:10})).toBe(0)
  expect(score(perfect)).toBe(6)
  expect(score({...perfect,shiny:true})).toBe(10)
  expect(grade(6.99,false)).toBe(3.49)
  expect(grade(7,false)).toBe(3.5)
  expect(readSoul(JSON.stringify({...soul(90,false,perfect),score:10})).score).toBe(6)
  for(const change of [{p:4},{purity:95.9},{ivs:[25,25,25,25]},{nature:1}])
    expect(score({...perfect,...change,shiny:true})).toBeLessThan(9.5)
  expect(score({p:3,purity:80,ivs:[22,22,22,22],nature:0})).toBe(3.86)
  for(let i=0;i<500;i++){
    const d=roll()
    expect(d.ivs.every(v=>v>=0&&v<=31)).toBe(true)
    expect(score(d)).toBeGreaterThanOrEqual(0)
    expect(score(d)).toBeLessThanOrEqual(6)
    expect(score(d,true)).toBeGreaterThanOrEqual(6)
    expect(score(d,true)).toBeLessThanOrEqual(10)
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
  const ids=Array.from({length:9},offering)
  const low=addHero(db,1,soul(0,false,{...perfect,p:1}))
  const ritual=(id:number)=>cmd({type:'sacrifice',ids:[...ids,id]})
  expect(()=>ritual(low)).toThrow('nota')
  expect(()=>ritual(ids[0])).toThrow()
  const id=offering()
  cmd({type:'lock',id,version:0,locked:true})
  expect(()=>ritual(id)).toThrow()
  cmd({type:'lock',id,version:1,locked:false})
  await send(1,{action:'list',item:id,version:2,currency:'gold',price:50})
  expect(()=>ritual(id)).toThrow()
  expect(roster(db,1)).toHaveLength(12)
  expect(wallet(db,1).gold).toBe(50000)
})
it('estende o bônus até 12h e aplica 35% de XP ao abate',()=>{
  const ritual=()=>cmd({type:'sacrifice',ids:Array.from({length:10},offering)})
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
  cmd({type:'team',ids:first.heroes.slice(0,b.teamLimit).map(h=>h.id)})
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
  const ids=Array.from({length:b.temple.count},offering)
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
  const ids=Array.from({length:b.temple.count},offering)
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

it('pausa a exploração e troca o orbe só na manifestação após abate',()=>{
  const settings={type:'auto',potion:0,orb:0,threshold:50,smart:true}
  cmd({...settings,auto:false})
  fixture({orbs:[10,0,0,1],enemy:{hp:30,max:30,damage:5,species:0,shiny:true}},100)
  expect(tick(10).state.enemy?.hp).toBe(30)
  cmd({...settings,auto:true})
  const first=tick().state
  expect(first.event?.hp).toBeGreaterThan(0)
  expect(first.event?.orb).toBeUndefined()
  const end=tick().state
  expect(end.event).toMatchObject({hp:0,orb:3,caught:true})
  expect(end.orb).toBe(0)
  expect(end.orbs).toEqual([10,0,0,0])
  expect(end.seen).toContain(0)
})

it('desarma limites antigos de liberação e preserva os escolhidos na nova escala',()=>{
  fixture({scoreVersion:2,releaseBelow:3.5},100)
  expect(cmd({type:'state'}).state.releaseBelow).toBe(3.5)
  fixture({scoreVersion:2,releaseBelow:5},100)
  expect(cmd({type:'state'}).state.releaseBelow).toBe(0)
  fixture({scoreVersion:undefined,releaseBelow:7},100)
  expect(cmd({type:'state'}).state.releaseBelow).toBe(0)
  cmd({type:'autoRelease',below:350})
  expect(cmd({type:'state'}).state.releaseBelow).toBe(3.5)
})

it('rejeita Astral no fim do ritual e reverte as nove reservas normais',()=>{
  const ids=[...Array.from({length:9},offering),grant()]
  expect(()=>cmd({type:'sacrifice',ids})).toThrow('Astrais')
  expect(roster(db,1).map(h=>h.id)).toEqual([1,...ids])
  expect(wallet(db,1).gold).toBe(50000)
})

it('a Égide exige nível 80, dura 12 horas e usa o instante da derrota inclusive offline',()=>{
  const ids=Array.from({length:b.temple.count},offering)
  const ward=()=>cmd({type:'ward',expectedFee:12000,ids})
  expect(()=>ward()).toThrow('nível máximo')
  const enemy={hp:10000,max:10000,damage:100000,species:90,shiny:false}
  fixture({zone:22,level:80,enemy},1)
  const active=ward()
  expect(active.state.wardUntil).toBe(now+12*3600000)
  expect(active.state.templeUntil).toBe(0)
  expect(active.wallet.gold).toBe(38000)
  expect(active.heroes).toHaveLength(1)
  expect(()=>ward()).toThrow('já ativa')
  expect(tick().state.rest).toBe(5)
  expect(tick(5).state.rest).toBe(0)
  // Settlement finishes after expiry but the lethal tick occurred before expiry.
  fixture({enemy,wardUntil:now+2000},1)
  expect(tick(3).state.rest).toBe(3)
  tick(3)
  fixture({enemy,wardUntil:now+1000},1)
  expect(tick().state.rest).toBe(15)
  expect(reconcile(db).ok).toBe(true)
})

it('reverte a Égide quando a última reserva é Astral ou falta ouro',()=>{
  fixture({zone:22,level:80},100)
  const ids=Array.from({length:9},offering)
  const ward=(id:number)=>cmd({type:'ward',expectedFee:12000,ids:[...ids,id]})
  const astral=grant(),last=offering()
  expect(()=>ward(astral)).toThrow('Astrais')
  db.transaction(()=>move(db,1,{gold:-38001},'fixture',1)).immediate()
  expect(()=>ward(last)).toThrow('Saldo')
  expect(wallet(db,1).gold).toBe(11999)
  expect(roster(db,1)).toHaveLength(12)
  expect(cmd({type:'state'}).state.wardUntil).toBe(0)
})

it('todos os mapas de 76 a 80 oferecem Lendários mais frequentes que Míticos',()=>{
  for(const zone of c.zones.filter(z=>z.min>=76)){
    const weight=(r:number)=>zone.spawnTable.reduce((n,t)=>n+(c.heroes[t.hero].rarity===r?t.weight:0),0)
    expect(weight(5)).toBeGreaterThan(0)
    expect(weight(4)).toBeGreaterThan(weight(5))
    expect(new Set(zone.spawnTable.map(t=>t.hero)).size).toBe(zone.spawnTable.length)
  }
})

it('rejeita cotação desatualizada da Égide sem consumir reservas ou ouro',()=>{
  const huntIncome={day:Math.floor(now/86400000)-1,current:2450000,previous:0}
  fixture({zone:22,level:80,huntIncome},100)
  const ids=Array.from({length:b.temple.count},offering)
  const {wardQuote}=cmd({type:'state'})
  expect(wardQuote).toEqual({earned:2450000,fee:32000})
  expect(()=>cmd({type:'ward',ids,expectedFee:12000})).toThrow('preço')
  expect(wallet(db,1).gold).toBe(50000)
  expect(roster(db,1)).toHaveLength(11)
  cmd({type:'ward',ids,expectedFee:wardQuote.fee})
  expect(wallet(db,1).gold).toBe(18000)
  expect(reconcile(db).ok).toBe(true)
})

it('usa a hora do abate offline e ignora o saldo preexistente na cotação',()=>{
  now=(Math.floor(now/86400000)+1)*86400000-2000
  db.prepare('UPDATE users SET last_ms=? WHERE id=1').run(now)
  const enemy={hp:1,max:1,damage:1,species:90,shiny:false}
  fixture({level:80,zone:22,enemy,auto:true,huntIncome:undefined},100)
  const result=tick(2)
  expect(result.wardQuote).toEqual({earned:killGold(80),fee:12000})
  expect(result.progress.gold).toBeGreaterThanOrEqual(killGold(80))
  expect(cmd({type:'state'}).wardQuote).toEqual(result.wardQuote)
})

it('debita a manutenção uma vez por acerto com o valor bruto e a retirada no livro de ouro',()=>{
  const huntIncome={day:Math.floor(now/86400000),current:b.upkeep.dailyAllowance,previous:0}
  const enemy={hp:1,max:1,damage:1,species:90,shiny:false}
  fixture({zone:22,level:80,huntIncome,endgameGold:b.upkeep.grace,enemy},100)
  const {progress,state}=tick(60)
  expect(progress.gold).toBeGreaterThan(0)
  expect(progress.upkeep).toBe(Math.floor(progress.gold*b.upkeep.percent/100))
  expect(state.endgameGold).toBe(b.upkeep.grace+progress.gold)
  expect(state.huntIncome.current).toBe(huntIncome.current+progress.gold)
  expect(cmd({type:'state'}).progress.upkeep).toBe(0)
  expect(wallet(db,1).gold).toBe(50000+progress.gold-progress.upkeep)
  expect(db.prepare("SELECT count(*) FROM transaction_logs WHERE action='expedition_upkeep'").pluck().get()).toBe(1)
  expect(reconcile(db).ok).toBe(true)
})

it('isenta o abate de meia-noite ao processar uma caçada offline',()=>{
  now=(Math.floor(now/86400000)+1)*86400000-1000
  db.prepare('UPDATE users SET last_ms=? WHERE id=1').run(now)
  const huntIncome={day:Math.floor(now/86400000),current:b.upkeep.dailyAllowance+50000,previous:0}
  const enemy={hp:1,max:1,damage:1,species:90,shiny:false}
  fixture({zone:22,level:80,huntIncome,endgameGold:b.upkeep.grace,enemy},100)
  const {progress,upkeep}=tick()
  expect(progress.gold).toBe(killGold(80))
  expect(progress.upkeep).toBe(0)
  expect(upkeep.dailyLeft).toBe(b.upkeep.dailyAllowance-progress.gold)
})
