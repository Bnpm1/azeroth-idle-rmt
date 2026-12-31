import {readdirSync} from 'node:fs'
import {afterEach,beforeEach,it,expect,vi} from 'vitest'
import {createElement} from 'react'
import {renderToStaticMarkup} from 'react-dom/server'
import {openDB,type DB} from '../server/db'
import {play} from '../server/game'
import {b,c,type Live,type Snapshot} from '../client/session'
import {Avatar,Combat,Maps,Box,Temple,Shop} from '../client/Adventure'


let db:DB
const now=1750000000000
const state=()=>play(db,1,{type:'state'}) as Snapshot
beforeEach(()=>{
  vi.spyOn(Date,'now').mockReturnValue(now)
  db=openDB()
  db.prepare("INSERT INTO users(email,hash,last_ms) VALUES('test','test',?)").run(now)
  db.exec('INSERT INTO wallets(user) VALUES(1)')
  play(db,1,{type:'state'})
})
afterEach(()=>{db.close();vi.restoreAllMocks()})

it('renderiza as cinco telas com o mesmo estado fornecido pelo servidor',()=>{
  const game=state(),hero=game.heroes[0]
  const view={live:{game,hero} as Live,go:vi.fn()}
  const render=(panel:typeof Combat)=>renderToStaticMarkup(createElement(panel,view))
  const combat=render(Combat)
  expect(combat).toContain(c.starter)
  const maps=render(Maps)
  for(const z of c.zones)expect(maps).toContain(z.name)
  expect(render(Box)).toContain('3.50')
  expect(render(Temple)).toContain('7.00')
  for(const name of [...c.potions,...c.orbs])expect(render(Shop)).toContain(name)
})
it('reconecta uma vez e preserva o teto VIP',()=>{
  db.prepare('INSERT INTO vip(user,expires_ms) VALUES(1,?)').run(now+3*86400000)
  vi.mocked(Date.now).mockReturnValue(now+2*86400000)
  const frame=state()
  expect(frame.progress.seconds).toBe(b.offlineHours.vip*3600)
  expect(frame.progress.kills).toBeGreaterThan(0)
  expect(state().progress.seconds).toBe(0)
})

it('separa as 93 células normais e astrais',()=>{
  const markup=new Set<string>()
  for(let species=-1;species<92;species++)for(const shiny of [true,false])
    markup.add(renderToStaticMarkup(createElement(Avatar,{species,shiny})))
  expect(markup.size).toBe(186)
})

it('mostra a redução diária e fecha o altar no nível máximo',()=>{
  const game=state(),view={live:{game,hero:game.heroes[0]} as Live,go:vi.fn()}
  game.state.level=b.progression.fatigueLevel
  game.state.zone=10
  const html=renderToStaticMarkup(createElement(Combat,view))
  expect(html).toContain('XP diário')
  expect(html).toContain(String(b.progression.fullKills))
  game.state.xpDay=Math.floor(Date.now()/86400000)
  game.state.dailyKills=b.progression.fullKills+b.progression.taperKills/2-1
  expect(renderToStaticMarkup(createElement(Combat,view))).toContain('52,5% da base')
  game.state.level=b.levelCap
  expect(renderToStaticMarkup(createElement(Temple,view))).toContain('Nível máximo atingido')
})

it('liga cada PNG enviado a uma unidade do catálogo',()=>{
  const files=readdirSync('public/sprites').filter(f=>f.endsWith('.png'))
  const heroes=c.heroes.filter(h=>h.sprite)
  expect(heroes.map(h=>h.sprite+'.png').sort()).toEqual(files.sort())
  expect(heroes).toHaveLength(44)
})
