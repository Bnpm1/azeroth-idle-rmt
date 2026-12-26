import {afterEach,beforeEach,describe,expect,it,vi} from 'vitest'
import request from 'supertest'
import {once} from 'node:events'
import {WebSocket} from 'ws'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {api} from '../server/api'
import {openDB,type DB} from '../server/db'
import {play} from '../server/game'
import {b,c,gear,initial,attributes,strike,curve} from '../server/combat'
import {World} from '../server/world'

let db:DB
const now=1700000000000
const run=(type:string,data:object={})=>play(db,1,{hero:1,type,...data})
const create=(name='Ari',spec=0,cls=0)=>run('create',{race:0,class:cls,spec,name})
const world=()=>new World(db,1,now)
function equipKit(id=1){
  for(let slot=0;slot<c.slots.length;slot++){
    const item=gear(80,4,1)
    item.data.stats=[20,20,20,20,0,0,20]
    const key=world().add({...item,slot})
    run('equip',{hero:id,item:key,version:0})
  }
}
function level(n:number,id=1){
  db.prepare("UPDATE heroes SET state=json_set(state,'$.level',?,'$.hp',?) WHERE id=?")
    .run(n,curve(b.hp,n),id)
}
beforeEach(()=>{
  db=openDB()
  vi.spyOn(Date,'now').mockReturnValue(now)
  db.prepare("INSERT INTO users(email,hash,last_ms) VALUES('seed','unused',?)").run(now)
  db.exec('INSERT INTO wallets(user) VALUES(1)')
})
afterEach(()=>{vi.restoreAllMocks();db.close()})

describe('combate',()=>{
  it('executa todas as 27 rotações, repete e cura',()=>{
    expect(c.classes).toHaveLength(9)
    c.classes.forEach((cls,id)=>{
      expect(cls.specs).toHaveLength(3)
      cls.specs.forEach((spec,index)=>{
        const h={id:1,user:1,name:'Ari',race:0,class:id,spec:index,state:initial(0)}
        const f={s:h.state,a:attributes(h,[])}
        f.s.hp=1
        for(const skill of [...spec.rotation,spec.rotation[0]]){
          expect(strike(f,f,1)).toBeGreaterThan(0)
          expect(f.s.skill).toBe(skill)
        }
        if(spec.role==='healer') expect(f.s.hp).toBeGreaterThan(1)
      })
    })
  })
  it('bloqueia o mapa após enrage e libera após vitória equipada',()=>{
    vi.spyOn(Math,'random').mockReturnValue(0.99)
    create()
    level(10)
    expect(run('boss').result).toMatchObject({reason:'enrage',second:b.zoneEnrage})
    expect(()=>run('map',{zone:2})).toThrow()
    equipKit()
    expect(run('boss').result).toMatchObject({win:true})
    expect(run('map',{zone:2}).heroes[0].state.zone).toBe(2)
  })
  it('concede exatamente 71 pontos até o nível 80 e exige pré-requisitos',()=>{
    create()
    expect(()=>run('talent',{node:0})).toThrow()
    level(10)
    expect(()=>run('talent',{node:1})).toThrow()
    run('talent',{node:0})
    expect(()=>run('talent',{node:0})).toThrow()
    level(80)
    for(const [node,max] of b.talentCaps.entries()){
      for(let i=node===0?1:0;i<max;i++) run('talent',{node})
    }
    expect(run('state').heroes[0].state.talents).toEqual([25,25,21])
    expect(()=>run('talent',{node:2})).toThrow()
  })
  it('valida equipe, recompensa BoP e bloqueia nova entrada no dia',()=>{
    create('Ari',2)
    create('Bia',0,4)
    create('Cai')
    create('Dan')
    create('Eva')
    for(let i=1;i<=5;i++) level(80,i)
    expect(()=>create('Fox')).toThrow()
    expect(()=>run('instance',{instance:0,team:[1,1]})).toThrow()
    const party={instance:0,team:[1,2,3,4,5]}
    expect(run('instance',party).result).toMatchObject({win:true})
    expect(world().items()[0]).toMatchObject({binding:'BoP',bound:1})
    expect(()=>run('instance',party)).toThrow(/Chaves/)
  })
})

describe('economia',()=>{
  it('mantém vínculo e rejeita versão obsoleta',()=>{
    create()
    const item=world().add(gear(10,2))
    expect(world().items()[0]).toMatchObject({bound:0,binding:'BoE'})
    expect(run('equip',{item,version:0}).heroes[0].gearScore).toBeGreaterThan(0)
    expect(()=>run('unequip',{item,version:0})).toThrow()
    run('unequip',{item,version:1})
    expect(world().items()[0]).toMatchObject({bound:1,equipped:null,version:2})
  })
  it('cobra cada nível até +15, protege falha e audita sem permitir alteração',()=>{
    create()
    const item=world().add(gear(10,3))
    run('profession',{job:4})
    const budget=b.upgradeGold.reduce((sum,cost)=>sum+cost,0)+b.upgradeGold[6]+100
    db.prepare('UPDATE wallets SET gold=?').run(budget)
    db.exec('UPDATE professions SET dust=100,scrolls=1')
    const rng=vi.spyOn(Math,'random').mockReturnValue(0)
    for(let i=0;i<15;i++){
      if(i===6){
        rng.mockReturnValueOnce(0.999)
        expect(run('enchant',{item,version:6,protect:true}).result).toMatchObject({success:false,plus:6})
      }
      expect(run('enchant',{item,version:i+Number(i>=6)}).result).toMatchObject({success:true,plus:i+1})
    }
    expect(()=>run('enchant',{item,version:16})).toThrow()
    expect(world().wallet.gold).toBe(100)
    expect(world().jobs[0]).toMatchObject({scrolls:0,dust:84})
    expect(db.prepare("SELECT count(*) n FROM transaction_logs WHERE action='enchant'").get()).toEqual({n:16})
    expect(()=>db.exec('UPDATE transaction_logs SET action=1')).toThrow()
    expect(()=>db.exec('DELETE FROM transaction_logs')).toThrow()
  })
  it('processa coleta, fabricação, desencanto e alquimia em background',()=>{
    create()
    function wait(t:number){vi.mocked(Date.now).mockReturnValue(now+t*1000)}
    wait(60)
    expect(run('profession',{job:2}).heroes[0].profession.ore).toBe(8)
    wait(90)
    run('profession',{job:4})
    const item=world().items().find(i=>i.data.rarity===2)!
    run('disenchant',{item:item.id,version:0})
    expect(world().jobs[0].dust).toBeGreaterThan(0)
    wait(100)
    run('profession',{job:1})
    wait(130)
    run('profession',{job:3})
    wait(160)
    expect(run('state').heroes[0].state.buff).toBe(b.buffSeconds)
  })
})

it.each([[false,21600],[true,86400]] as const)('limite offline VIP=%s, ignora relógio adulterado e não repete saldo',(vip,seconds)=>{
  create()
  if(vip) db.prepare('INSERT INTO vip(user,expires_ms) VALUES(1,?)').run(now+999999999)
  vi.spyOn(Math,'random').mockReturnValue(0.99)
  const fake={timestamp:0,last_ms:0,seconds:99999999,now:Number.MAX_SAFE_INTEGER,vip:true}
  expect(run('state',fake).progress.seconds).toBe(0)
  vi.mocked(Date.now).mockReturnValue(now+48*3600000+750)
  const r=run('state',fake)
  expect(r.progress.seconds).toBe(seconds)
  expect(r.heroes[0].profession.ore).toBe(seconds/30*4)
  expect(r.heroes[0].state.kills).toBeGreaterThan(b.pity)
  expect(world().items().filter(i=>i.data.rarity===5 && !i.bound)).toHaveLength(0)
  expect(r.heroes[0].state.pity).toBe(0)
  expect(run('state',fake).progress).toEqual({seconds:0,gold:0,drops:0})
  expect(world().wallet.gold).toBe(r.progress.gold)
  vi.mocked(Date.now).mockReturnValue(now+48*3600000+1000)
  expect(run('state').progress.seconds).toBe(1)
})

it('persiste em WAL e desfaz toda a cobrança quando falha a auditoria',()=>{
  const dir=mkdtempSync(join(tmpdir(),'idle-'))
  const disk=openDB(join(dir,'game.sqlite'))
  try {
    expect(disk.pragma('journal_mode',{simple:true})).toBe('wal')
    expect(disk.pragma('foreign_keys',{simple:true})).toBe(1)
  } finally {disk.close();rmSync(dir,{recursive:true})}
  create()
  run('profession',{job:4})
  const item=world().add(gear(10,2))
  db.exec(`UPDATE wallets SET gold=500; UPDATE professions SET dust=20;
    CREATE TRIGGER deny BEFORE INSERT ON transaction_logs BEGIN SELECT RAISE(ABORT,'denied'); END`)
  expect(()=>run('enchant',{item,version:0})).toThrow('denied')
  expect(world().wallet.gold).toBe(500)
  expect(world().jobs[0].dust).toBe(20)
  expect(world().items()[0]).toMatchObject({version:0,plus:0})
})

it('autentica REST e WebSocket e envia tick real',async()=>{
  vi.restoreAllMocks()
  const server=api(db,'local-test-secret')
  server.listen(0,'127.0.0.1')
  await once(server,'listening')
  const address=server.address()
  if(!address||typeof address==='string') throw Error()
  const http=request(server)
  const socket=new WebSocket('ws://127.0.0.1:'+address.port+'/ws')
  try {
    await once(socket,'open')
    await http.get('/api/state').expect(401)
    const creds={email:'demo@example.org',password:'abcdefgh',role:'ADMIN'}
    const reg=await http.post('/api/register').send(creds).expect(200)
    expect(reg.body.wallet.gold).toBe(0)
    const login=await http.post('/api/login').send(creds).expect(200)
    const token=login.body.token
    await http.post('/api/create').set('Authorization','Bearer '+token)
      .send({name:'Ari',race:0,class:0,spec:0,level:80}).expect(200)
    const next=async()=>JSON.parse(String((await once(socket,'message'))[0]))
    socket.send(JSON.stringify({type:'auth',token,timestamp:0}))
    expect((await next()).heroes[0].state.level).toBe(1)
    expect((await next()).type).toBe('tick')
  } finally {
    socket.terminate()
    server.shutdown()
  }
})

it('ativa passivas raciais de acordo com o tipo de dano',()=>{
  const hero={id:1,user:1,name:'Ari',race:0,class:0,spec:0,state:initial(0)}
  const attrs=(race:number,cls=0)=>attributes({...hero,race,class:cls},[])
  expect(attrs(0).xp).toBeGreaterThan(1)
  expect(attrs(0).rep).toBeGreaterThan(1)
  expect(attrs(1).mining).toBeGreaterThan(1)
  expect(attrs(2).dodge).toBeGreaterThan(0)
  expect(attrs(3).healing).toBeGreaterThan(1)
  expect(attrs(4).power).toBeGreaterThan(attrs(0).power)
  expect(attrs(4,6).power).toBe(attrs(0,6).power)
  expect(attrs(5).leech).toBeGreaterThan(0)
  expect(attrs(6).hp).toBeGreaterThan(attrs(0).hp)
  expect(attrs(7,6).crit).toBeGreaterThan(attrs(7).crit)
})

it('executa cinco efeitos lendários e acumula bônus de 2 e 4 peças',()=>{
  create()
  vi.spyOn(Math,'random').mockReturnValue(0)
  for(const [index,legend] of c.legends.entries()){
    const item=world().add(gear(80,5,0,index))
    run('equip',{item,version:0})
    const w=world()
    const f=w.fighter(w.heroes[0])
    f.s.hp=1
    const damage=strike(f,f,0.1)
    expect(f.s.proc).toBe(legend.proc)
    if(index===1) expect(f.s.shield).toBeGreaterThan(0)
    if(index===3) expect(f.s.hp).toBeGreaterThan(1)
    if(index===4) expect(damage).toBe(f.a.power*b.critMultiplier*b.procExecute)
    run('unequip',{item,version:1})
  }
  const base=run('state').heroes[0].power
  for(let slot=0;slot<4;slot++){
    const part=gear(80,4,10)
    part.data.stats.fill(0)
    const item=world().add({...part,slot})
    const power=run('equip',{item,version:0}).heroes[0].power
    expect(power).toBeCloseTo(base*(1+(slot>=1?b.setPower[0]:0)+(slot===3?b.setPower[1]:0)))
  }
})

it('alcança 80 percorrendo as zonas sem editar o nível ou o desbloqueio',()=>{
  create()
  vi.spyOn(Math,'random').mockReturnValue(0.99)
  equipKit()
  const item=world().equipped[0]
  run('profession',{job:4})
  db.exec('UPDATE wallets SET gold=10000; UPDATE professions SET dust=100')
  for(let i=0;i<b.progression.minPlus;i++)run('enchant',{item:item.id,version:item.version+i})
  let time=now
  for(const zone of [0,2,4,6,8,10,11,12,13,14,15]){
    run('map',{zone})
    let status=world().heroes[0].state
    for(let session=0;session<100&&status.level<c.zones[zone].max;session++){
      time+=b.offlineHours.free*3600000
      vi.mocked(Date.now).mockReturnValue(time)
      status=run('tick').heroes[0].state
    }
    if(zone===0)expect(run('instance',{instance:0,team:[1]}).result).toMatchObject({win:true})
    expect(status.level).toBe(c.zones[zone].max)
    expect(run('boss').result).toMatchObject({win:true})
  }
  expect(world().heroes[0].state.level).toBe(80)
},30000)
