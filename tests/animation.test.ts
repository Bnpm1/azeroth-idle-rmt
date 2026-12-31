import {readFileSync} from 'node:fs'
import {it,expect,vi} from 'vitest'
import {cel} from '../client/src/features/map-canvas/sprites/art'
import {colors} from '../client/src/features/map-canvas/sprites'
import {mapClock} from '../client/src/features/map-canvas/clock'
import {c} from '../client/session'

it('valida as 44 folhas de vinte quadros e os desenhos indexados das outras 48 espécies',()=>{
  const shapes=new Set<string>()
  for(const {id,sprite} of c.heroes){
    if(sprite){
      const png=readFileSync('public/sprites/heroes/'+id+'.png')
      expect([png.readUInt32BE(16),png.readUInt32BE(20)]).toEqual([256,320])
      shapes.add(png.toString('base64'))
      continue
    }
    const frames=[0,1,2,3].map(t=>cel(id,t))
    shapes.add(frames[0].toString())
    expect(new Set(frames.map(f=>f.toString())).size).toBeGreaterThan(1)
    for(const f of frames){
      expect(Math.max(...f)).toBeLessThan(colors(id).length)
      expect(f.some(i=>colors(id)[i]!==colors(id,true)[i])).toBe(true)
    }
  }
  expect(shapes.size).toBe(92)
})

it('recupera a cadência quando rAF cai para 1 Hz, volta ao rAF e pausa em segundo plano',()=>{
  vi.useFakeTimers({toFake:['setTimeout','clearTimeout','performance']})
  const doc=Object.assign(new EventTarget(),{hidden:false})
  let callback=()=>{}
  vi.stubGlobal('window',globalThis)
  vi.stubGlobal('document',doc)
  vi.stubGlobal('requestAnimationFrame',(f:()=>void)=>{callback=f;return 1})
  vi.stubGlobal('cancelAnimationFrame',()=>{callback=()=>{}})
  try{
    const paint=vi.fn()
    const stop=mapClock(paint)
    for(let i=0;i<3;i++){callback();vi.advanceTimersByTime(1000)}
    expect(paint.mock.calls.length).toBeGreaterThan(172)
    expect(paint.mock.calls.length).toBeLessThan(182)
    expect(paint.mock.lastCall?.[1]).toBe(true)
    for(let i=0;i<20;i++){callback();vi.advanceTimersByTime(17)}
    expect(paint.mock.lastCall?.[1]).toBe(false)
    doc.hidden=true
    doc.dispatchEvent(new Event('visibilitychange'))
    paint.mockClear()
    vi.advanceTimersByTime(1000)
    expect(paint).not.toHaveBeenCalled()
    doc.hidden=false
    doc.dispatchEvent(new Event('visibilitychange'))
    callback()
    expect(paint).toHaveBeenCalledOnce()
    stop()
    expect(vi.getTimerCount()).toBe(0)
  }finally{vi.useRealTimers();vi.unstubAllGlobals()}
})
