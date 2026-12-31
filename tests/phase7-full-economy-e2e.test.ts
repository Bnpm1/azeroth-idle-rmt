import {randomUUID} from 'node:crypto'
import {mkdtempSync,readFileSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {Worker} from 'node:worker_threads'
import {once} from 'node:events'
import request from 'supertest'
import {expect,it,vi} from 'vitest'
import {api} from '../server/api'
import {openDB} from '../server/db'
import {autoRelease,b,c,capture,initial,score,shinyChance,encounter,soul} from '../server/combat'
import {play} from '../server/game'
import {move,wallet} from '../server/ledger'
import {economy} from '../server/economy'
import {auctionFee,expire,offers} from '../server/auctions'
import {roster} from '../server/world'
import {reconcile} from '../server/reconcile'
import type {Study7} from '../scripts/simulate-and-balance'
import {report7} from '../scripts/phase7-report'
import {total,burn,supplies,sum} from '../scripts/phase7'

// Force the rare random draws only inside this test. No direct insert of souls.
const rng=vi.hoisted(()=>({force:false,ordinary:false,encounters:0,manifest:false}))
vi.mock('node:crypto',async original=>{
  const actual=await original<typeof import('node:crypto')>()
  function forced(max:number){
    if(max===18000000){
      rng.manifest=rng.encounters++>0
      return rng.manifest?max-1:0
    }
    if(max===1000000&&rng.manifest){rng.manifest=false;return 0}
    return max-1
  }
  return {...actual,randomInt:(max:number)=>rng.ordinary?(max===18000000?max-1:0):rng.force?forced(max):actual.randomInt(max)}
})

async function race(file:string,id:number){
  const gate=new SharedArrayBuffer(4)
  const workers=[2,3].map(user=>new Worker(`
    const {parentPort,workerData:{file,id,user,gate}}=require('node:worker_threads')
    const load=name=>require('tsx/cjs/api').require('./server/'+name+'.ts',process.cwd()+'/worker.cjs')
    const db=load('db').openDB(file)
    const {economy}=load('economy')
    parentPort.postMessage('ready')
    Atomics.wait(new Int32Array(gate),0,0,15000)
    economy(db,user,{action:'buy',id,version:0,key:require('node:crypto').randomUUID()})
      .then(()=>parentPort.postMessage('ok'),e=>parentPort.postMessage(e.message))
      .finally(()=>db.close())
  `,{eval:true,workerData:{file,id,user,gate}}))
  try{
    await Promise.all(workers.map(w=>once(w,'message')))
    const results=Promise.all(workers.map(w=>once(w,'message')))
    Atomics.store(new Int32Array(gate),0,1)
    Atomics.notify(new Int32Array(gate),0)
    const responses=(await results).flat()
    expect(responses.sort()).toEqual(['Oferta alterada ou encerrada. Atualize a lista.','ok'])
  }finally{await Promise.all(workers.map(w=>w.terminate()))}
}

it('registra, abastece, combate, captura, sacrifica e liquida uma única venda RMT em WAL',async()=>{
  const dir=mkdtempSync(join(tmpdir(),'phase7-'))
  const db=openDB(join(dir,'game.sqlite')),server=api(db,randomUUID())
  let now=Date.now()
  vi.spyOn(Date,'now').mockImplementation(()=>now)
  try{
    for(const id of [1,2,3]){
      await request(server).post('/api/register').send({email:'user'+id+'@example.org',
        password:randomUUID(),starterId:c.starterChoices[id-1]}).expect(200)
      db.transaction(()=>move(db,id,id===1?{gold:100000}:{credits:1000},'fixture',id)).immediate()
    }
    const send=(x:object)=>play(db,1,x)
    send({type:'supply',tier:0,quantity:100,kind:'potions',key:randomUUID()})
    send({type:'supply',tier:3,quantity:25,kind:'orbs',key:randomUUID()})
    expect(wallet(db,1).gold).toBe(100000-100*b.potions[0].cost-25*b.orbs[3].cost)
    send({type:'auto',potion:0,orb:3,threshold:70})
    send({type:'train'})
    expect(()=>send({type:'train'})).toThrow('ativo')
    rng.force=true
    let heals=0,kills=0,attempts=0
    for(let i=0;i<200&&kills<11;i++){
      now+=1000
      const {progress:p,state:s}=send({type:'tick'})
      heals+=p.potions;kills+=p.kills;attempts+=p.attempts
      if(p.drops)expect(s.event).toMatchObject({hp:0,caught:true,orb:3})
    }
    expect(heals).toBeGreaterThan(0)
    expect(kills).toBe(11);expect(attempts).toBe(11)
    const captured=roster(db,1).filter(h=>!h.locked)
    expect(captured).toHaveLength(11)
    for(const {data:h} of captured){
      expect(h).toMatchObject({p:5,purity:100,ivs:[31,31,31,31],nature:12,score:h.shiny?9:5.45})
      expect(score(h)).toBe(h.score)
    }
    const [lot,...food]=captured
    const before=wallet(db,1).gold
    expect(lot.data.shiny).toBe(true)
    expect(()=>send({type:'sacrifice',ids:captured.slice(0,10).map(h=>h.id)})).toThrow('Astrais')
    expect(roster(db,1)).toHaveLength(12)
    const ritual=send({type:'sacrifice',ids:food.map(h=>h.id)})
    expect(ritual.state.templeUntil).toBe(now+14400000)
    expect(wallet(db,1).gold).toBe(before-b.temple.fee)
    expect(roster(db,1)).toHaveLength(2)
    now+=1000
    let hit=send({type:'tick'})
    for(let n=0;n<25&&!hit.progress.kills;n++){now+=1000;hit=send({type:'tick'})}
    expect(hit.progress.gainedXP).toBe(Math.round((b.xpKill[0]+b.xpKill[1])*1.35))
    rng.force=false
    await economy(db,1,{action:'list',key:randomUUID(),item:lot.id,version:lot.version,currency:'credits',price:1000,buyout:1000})
    expect(offers(db,{shiny:false,minScore:b.temple.minScore})).toHaveLength(0)
    const [offer]=offers(db,{p:5,shiny:true})
    await race(db.name,offer.id)
    expect(offers(db)).toHaveLength(0)
    expect([2,3].flatMap(id=>roster(db,id)).filter(h=>h.id===lot.id)).toHaveLength(1)
    expect(wallet(db,2).credits+wallet(db,3).credits).toBe(1000)
    expect(wallet(db,1)).toMatchObject({escrow:880,credits:0})
    expect(reconcile(db).ok).toBe(true)
    now+=86400000;expire(db)
    expect(wallet(db,1)).toMatchObject({escrow:0,credits:880})
    expect(reconcile(db).ok).toBe(true)
  }finally{rng.force=false;vi.restoreAllMocks();server.shutdown();db.close();rmSync(dir,{recursive:true})}
},60000)

it('aplica a manifestação de 6,9% apenas aos alvos normais após o abate',()=>{
  expect(b.manifest).toBe(.069)
  const state=initial()
  state.orb=b.orbs.length-1
  state.orbs[state.orb]=2
  const target={species:0,hp:0,max:1,damage:1,shiny:false}
  expect(capture(state,{...target,hp:1,shiny:true},0,10,1,()=>0)).toBeUndefined()
  expect(capture(state,target,0,10,1,()=>69000)).toBeUndefined()
  expect(state.orbs[state.orb]).toBe(2)
  expect(capture(state,target,0,10,1,max=>max===1000000?68999:0)).toMatchObject({shiny:false})
  expect(capture(state,{...target,shiny:true},0,10,1,max=>max-1)).toMatchObject({shiny:true})
  expect(state.orbs[state.orb]).toBe(0)
})

it('audita âncoras, limites de ajuste e o fechamento da Fase 7',()=>{
  expect(b.awakening.map(x=>x.probability)).toEqual([.5,.3,.16,.0391,.0009])
  expect(shinyChance(false,1)).toBe(1/180000)
  expect([b.cooldown,b.temple.count,b.temple.minScore,b.temple.bonus,b.eliteFloor]).toEqual([3,10,3.5,.35,9.5])
  expect([auctionFee(100,false,true),auctionFee(100,true,true)]).toEqual([8,12])
  const study:Study7=JSON.parse(readFileSync('reports/phase7.json','utf8'))
  expect(report7(study)).toBe(readFileSync('BALANCE_REPORT.md','utf8'))
  expect(study.history.length).toBeLessThanOrEqual(15)
  let prev=study.before
  function audit(old:unknown,current:unknown){
    if(typeof old==='number')expect(Math.abs(Number(current)-old)).toBeLessThanOrEqual(old*.2+1e-7)
    else for(const [key,value] of Object.entries(old as object))audit(value,(current as Record<string,unknown>)[key])
  }
  for(const step of study.history){audit(prev,step.parameters);prev=step.parameters}
  expect(b).toMatchObject(prev)
  expect(study.rows).toHaveLength(300)
  for(const p of study.rows){
    expect(p.days).toHaveLength(30)
    expect(p.gold).toBe(sum(p.days.map(d=>d.gold+d.net-burn(d))))
    expect(p.heroic).toBeGreaterThan(0)
  }
  const [free,vip]=study.history.at(-1)!.metrics!
  expect(free.hero).toBeGreaterThanOrEqual(12);expect(free.hero).toBeLessThanOrEqual(16)
  expect(vip.hero).toBeGreaterThanOrEqual(7);expect(vip.hero).toBeLessThanOrEqual(10)
  const month=total(study.rows.flatMap(p=>p.days))
  const late=total(study.rows.flatMap(p=>p.days.slice(14)))
  expect(late.gold/burn(late)).toBeGreaterThanOrEqual(1.04)
  expect(late.gold/burn(late)).toBeLessThanOrEqual(1.16)
  expect(supplies(late)/burn(late)).toBeGreaterThanOrEqual(.55)
  expect(month.food/month.captures).toBeGreaterThanOrEqual(.08)
  expect(month.food/month.captures).toBeLessThanOrEqual(.14)
  expect(month.elite/month.captures).toBeLessThan(.0005)
  expect(month.invalid).toBe(0)
  expect(sum(month.bands)).toBe(month.captures)
  expect(month.bands.every(n=>n/month.captures<.30)).toBe(true)
  expect(month.full).toBeLessThan(14968962)
  expect(month.released).toBeGreaterThan(0)
  // Capture volume changes with orb success. Compare P5 per capture.
  const p5Rate=month.p5/month.captures
  expect(p5Rate).toBeLessThan(.001)
  expect(Math.abs(p5Rate-b.awakening[4].probability)).toBeLessThan(.00005)
  const {bins,p5,astral,both,zones}=study.counts
  expect(month.captures).toBeGreaterThanOrEqual(12000000)
  expect(month.captures).toBeLessThan(13000000)
  expect(sum(bins)).toBe(month.captures)
  expect(sum(zones)).toBe(month.captures)
  expect(sum(p5)).toBe(month.p5)
  expect(sum(astral)).toBe(month.rare[2])
  expect(bins.every((n,k)=>k%1001<=600||n===astral[k])).toBe(true)
  expect(astral.every((n,k)=>k%1001>=600||n===0)).toBe(true)
  expect(p5.every((n,k)=>k%1001<=600||n===both[k])).toBe(true)
  const tiers=month.astralHist.slice(6)
  expect(tiers.every((n,i)=>i===0||n<=tiers[i-1])).toBe(true)
  expect(bins.every((n,k)=>both[k]<=Math.min(p5[k],astral[k])&&p5[k]+astral[k]-both[k]<=n)).toBe(true)
  expect(b.captureTargets).toEqual([55,30,12,2.95,.035,.015])
  for(const [i,target] of b.captureTargets.entries()){
    const cells=bins.slice(1001*i,1001*(i+1))
    expect(sum(cells)).toBe(sum(zones.filter((_,j)=>j%c.rarities.length===i)))
    const observed=100*sum(cells)/month.captures
    expect(Math.abs(observed-target)).toBeLessThan([.5,.5,.35,.15,.005,.003][i])
    for(let j=0;j<=10;j++)expect(sum(cells.slice(j*100,j*100+100))).toBe(month.rarityScores[11*i+j])
  }
  expect(month.rare[2]).toBeLessThan(5749)
  expect(month.zones).toHaveLength(c.zones.length)
  expect(month.zones.every(kills=>kills>0)).toBe(true)
  expect(month.p34).toBeGreaterThan(month.food/2)
  expect(supplies(month)/burn(month)).toBeGreaterThanOrEqual(.55)
  for(const profile of study.history.at(-1)!.metrics!){
    expect(profile.margin).toBeGreaterThanOrEqual(.15)
    expect(profile.margin).toBeLessThanOrEqual(.35)
  }
  expect(month.net).toBe(0)
  expect(sum(month.rarityScores)).toBe(month.captures)
  expect(sum(month.astralHist)).toBe(month.rare[2])
  expect(month.aboveFive/(month.captures-month.rare[2])).toBeLessThan(.03)
  expect(sum(month.hist)).toBe(month.captures)
  expect(study.matrix.every(m=>m.high/m.trials>.8)).toBe(true)
})

it('atinge cada espécie pelo sorteio real da sua zona sem abrir raridades antecipadas',()=>{
  const species=new Set<number>()
  for(const zone of c.zones){
    let ticket=0
    for(const item of zone.spawnTable){
      let first=true
      const e=encounter(zone.id,zone.min,false,1,max=>{
        if(!first)return max-1
        first=false
        return ticket
      })
      expect(e.species).toBe(item.hero)
      expect(zone.min).toBeGreaterThanOrEqual([1,1,1,50,68,76][c.heroes[e.species].rarity])
      species.add(e.species)
      ticket+=Math.round(item.weight*10000)
    }
  }
  expect(species.size).toBe(92)
})

it('libera somente duplicatas novas abaixo da nota e preserva exceções',()=>{
  const h=soul(0,false,{p:1,ivs:[1,2,3,4],purity:50,nature:10})
  expect(autoRelease(h,7,true)).toBe(true)
  expect(autoRelease(h,7,false)).toBe(false)
  expect(autoRelease(h,0,true)).toBe(false)
  expect(autoRelease(h,h.score,true)).toBe(false)
  for(const patch of [{shiny:true},{p:5},{rarity:4},{rarity:5},{recruit:true}]){
    expect(autoRelease({...h,...patch},10,true)).toBe(false)
  }
})

it('aplica a regra offline no servidor, sem apagar a coleção ou devolver orbes',()=>{
  const db=openDB()
  let now=Date.now()
  vi.spyOn(Date,'now').mockImplementation(()=>now)
  try{
    db.prepare("INSERT INTO users(email,hash,last_ms) VALUES('box@example.org','test',?)").run(now)
    db.exec('INSERT INTO wallets(user) VALUES(1)')
    const send=(x:object)=>play(db,1,x)
    const state=()=>send({type:'state'})
    expect(state().state.releaseBelow).toBe(0)
    for(const below of [-1,1001,1.25])expect(()=>send({type:'autoRelease',below})).toThrow()
    expect(send({type:'autoRelease',below:675}).state.releaseBelow).toBe(6.75)
    rng.ordinary=true
    now+=60000
    const offline=state()
    expect(offline.heroes).toHaveLength(2)
    expect(offline.progress.drops).toBe(1)
    expect(offline.progress.released).toBeGreaterThan(0)
    expect(offline.state.released).toBe(offline.progress.released)
    expect(offline.state.orbs[0]).toBe(b.startingOrbs-1-offline.progress.released)
    expect(db.prepare("SELECT count(*) FROM transaction_logs WHERE action='auto_release'").pluck().get()).toBe(offline.state.released)
    send({type:'autoRelease',below:0})
    now+=60000
    const later=state()
    expect(later.heroes.length).toBeGreaterThan(2)
    expect(later.heroes[1].id).toBe(offline.heroes[1].id)
    expect(later.state.released).toBe(offline.state.released)
    expect(reconcile(db).ok).toBe(true)
  }finally{rng.ordinary=false;vi.restoreAllMocks();db.close()}
})
