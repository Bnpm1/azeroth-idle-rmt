import {afterEach,beforeEach,it,expect,vi} from 'vitest'
import {createElement} from 'react'
import {renderToStaticMarkup} from 'react-dom/server'
import {openDB,type DB} from '../server/db'
import {play} from '../server/game'
import {World} from '../server/world'
import {gear} from '../server/combat'
import {b,c,type Live,type Snapshot} from '../client/session'
import {Combat,Maps,Instances,Jobs,Talents} from '../client/Adventure'
import {Inventory} from '../client/Inventory'

let db:DB
const now=1750000000000
const state=()=>play(db,1,{type:'state'}) as Snapshot
beforeEach(()=>{
  vi.spyOn(Date,'now').mockReturnValue(now)
  db=openDB()
  db.prepare("INSERT INTO users(email,hash,last_ms) VALUES('test','test',?)").run(now)
  db.exec('INSERT INTO wallets(user) VALUES(1)')
  play(db,1,{type:'create',name:'Hera',race:7,class:6,spec:1})
})
afterEach(()=>{db.close();vi.restoreAllMocks()})

it('renderiza as seis telas com o mesmo estado fornecido pelo servidor',()=>{
  const game=state(),hero=game.heroes[0]
  const view={live:{game,hero} as Live,go:vi.fn()}
  const render=(panel:typeof Combat)=>renderToStaticMarkup(createElement(panel,view))
  const combat=render(Combat)
  expect(combat).toContain(c.zones[c.factions[1].start].name)
  expect(combat).toContain(c.races[7].name)
  for(const skill of hero.spec.rotation) expect(combat).toContain(skill)
  const maps=render(Maps)
  for(const z of c.zones) expect(maps).toContain(z.name)
  const instances=render(Instances)
  for(const d of c.instances) expect(instances).toContain(d.name)
  const inventory=render(Inventory)
  for(const slot of c.slots) expect(inventory).toContain(slot)
  const jobs=render(Jobs)
  for(const job of c.professions) expect(jobs).toContain(job)
  const talents=render(Talents)
  for(const node of hero.spec.talents) expect(talents).toContain(node)
})
it('reconecta a Warband, detalha os ganhos uma vez e preserva o teto VIP',()=>{
  play(db,1,{type:'create',name:'Ari',race:0,class:0,spec:0})
  db.prepare('INSERT INTO vip(user,expires_ms) VALUES(1,?)').run(now+200000000)
  vi.mocked(Date.now).mockReturnValue(now+100000000)
  const game=state()
  expect(game.vip).toBe(true)
  expect(game.progress).toMatchObject({cap:b.offlineHours.vip*3600,seconds:86400})
  if(!('changes' in game.progress)) throw Error('Resumo ausente')
  expect(game.progress.changes).toHaveLength(2)
  for(const h of game.heroes){
    expect(game.progress.changes.find(v=>v.id===h.id)).toMatchObject({
      level:1,finalLevel:h.state.level,kills:h.state.kills,ore:h.profession.ore
    })
  }
  expect(state().progress.seconds).toBe(0)
})
it('encontra o equipamento além da página inicial e sinaliza alterações a outras abas',()=>{
  const w=new World(db,1,now)
  let id=0
  for(let i=0;i<101;i++) id=w.add(gear(12,2))
  const first=state()
  expect(first.inventory.length).toBe(100)
  const second=play(db,1,{type:'state',after:first.inventory.at(-1)!.id})
  expect(second.inventory?.map(i=>i.id)).toEqual([id])
  play(db,1,{type:'equip',item:id,hero:1,version:0})
  const tick=play(db,1,{type:'tick'})
  expect(tick.revision.command).toBeGreaterThan(first.revision.command)
  expect(tick.equipped[0]).toMatchObject({id,version:1,bound:1})
  expect(tick.heroes[0].gearScore).toBeGreaterThan(0)
})
