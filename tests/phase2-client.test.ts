import {Workshop} from '../client/Workshop'
import {Legacy} from '../client/Legacy'
import {palette,swap,tintPixels} from '../client/src/features/map-canvas/sprites'
import {Blessing} from '../client/src/features/map-canvas'
import {Dex} from '../client/src/features/map-canvas/Collection'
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
  const hub=render(Legacy)
  for(const text of ["Vínculo de Alma","Prestígio","Montarias","Guilda","Chefe e raide","Adicionar 25 espaços"])expect(hub).toContain(text)
  expect(combat).toContain(c.starter)
  expect(combat).toContain('Auto-Caça')
  expect(render(Dex).match(/<canvas/g)).toHaveLength(c.heroes.length)
  const maps=render(Maps)
  for(const z of c.zones)expect(maps).toContain(z.name)
  expect(render(Box)).toContain('3.50')
  expect(render(Box)).toContain('Liberação automática')
  expect(render(Box)).toContain('Nota mínima para guardar')
  expect(render(Temple)).toContain('3.50')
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

it('troca as cores do manto e dos detalhes das 92 espécies',()=>{
  for(const def of c.heroes){
    const base=palette(def.id),alternate=palette(def.id,true)
    const rgba=(n:number)=>[n>>16,n>>8&255,n&255,255]
    const data=new Uint8ClampedArray(base.flatMap(rgba))
    swap(data,base,alternate)
    expect([...data]).toEqual(alternate.flatMap(rgba))
    expect(renderToStaticMarkup(createElement(Avatar,{species:def.id,shiny:true}))).toContain('astral')
  }
})

it('mostra a redução diária e troca a bênção no nível máximo',()=>{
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
  expect(renderToStaticMarkup(createElement(Combat,view))).toContain("Manutenção de expedição")
  const altar=renderToStaticMarkup(createElement(Temple,view))
  expect(altar).toContain(c.wardName)
  expect(altar).toContain('12.000')
  expect(altar).toContain('2.200.000')
  game.wardQuote={earned:2700000,fee:52000}
  const updated=renderToStaticMarkup(createElement(Temple,view))
  expect(updated).toContain('52.000')
  expect(updated).toContain('40.000')
  expect(altar).not.toContain('Bênção de XP')
  game.state.wardUntil=now+3600000
  const hud=renderToStaticMarkup(createElement(Blessing,view))
  expect(hud).toContain(c.wardName)
  expect(hud).toContain('1:00:00')
})

it('liga cada PNG enviado a uma unidade e recolore apenas a variante astral',()=>{
  const files=readdirSync('public/sprites/heroes').filter(f=>f.endsWith('.png'))
  const heroes=c.heroes.filter(h=>h.sprite)
  for(const file of files)expect(c.heroes[Number(file.slice(0,-4))]).toBeDefined()
  for(const h of heroes){
    const [base]=palette(h.id)
    const source=[base>>16,base>>8&255,base&255]
    const pixels=new Uint8ClampedArray([...source,255,...source,192,1,2,3,0,0,0,0,255])
    tintPixels(pixels,h.id)
    expect([...pixels.slice(0,3)]).not.toEqual(source)
    expect([...pixels.slice(3)]).toEqual([255,...source,192,1,2,3,0,0,0,0,255])
  }
})

it('mostra as opções da Oficina para a montaria equipada e a semana da guilda',()=>{
  const game=state()
  game.state.legacy.mounts=[0]
  game.state.legacy.equipped=0
  const html=renderToStaticMarkup(createElement(Workshop,{game,buy:(_order,_price,label)=>label}))
  for(const text of ['Variante astral','Armadura dourada','Elevar prestígio','Expedição de guilda','Forja de fragmentos',...c.mountTrails])
    expect(html).toContain(text)
})
