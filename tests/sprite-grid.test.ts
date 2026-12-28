import {expect,it} from 'vitest'
import {facing,frameRect,rows} from '../client/src/features/map-canvas/sprites/frames'
import {swapRamps} from '../client/src/features/map-canvas/sprites/hsl'
import {palette} from '../client/src/features/map-canvas/sprites'
import {c} from '../client/session'

it.each([32,48,64])('recorta 4 por 5 com quadros de %i px',n=>{
  for(let row=0;row<5;row++)for(let col=0;col<4;col++){
    expect(frameRect(n*4,n*5,row,col+4)).toEqual({frameWidth:n,frameHeight:n,sx:n*col,sy:n*row})
  }
  expect(frameRect(n*4,n,4,2,false)).toEqual({frameWidth:n,frameHeight:n,sx:n*2,sy:0})
})
it('retém a direção em repouso e ignora sobras da divisão inteira',()=>{
  expect(frameRect(131,244,rows.attack,3)).toEqual({frameWidth:32,frameHeight:48,sx:96,sy:192})
  expect([[0,4],[-1,0],[4,0],[0,-4],[0,0]].map(([x,y])=>facing(x,y,rows.east))).toEqual([0,1,2,3,2])
})
it('usa os cinco canais e preserva o delta de luminosidade e alfa',()=>{
  const base=[0xff0000,0x00ff00,0x0000ff,0xff00ff,0x00ffff]
  const alt=[0x0000ff,0xff00ff,0x00ffff,0xff0000,0x00ff00]
  const rgba=(x:number)=>[x>>16,x>>8&255,x&255,255]
  const keep=[255,0,0,200,40,0,0,255,255,255,0,255,120,100,100,255,255,0,0,0]
  const pixels=new Uint8ClampedArray([...base.flatMap(rgba),155,0,0,201,255,100,100,255,...keep])
  swapRamps(pixels,base,alt)
  expect([...pixels]).toEqual([...alt.flatMap(rgba),0,0,155,201,100,100,255,255,...keep])
  for(const h of c.heroes){
    expect(palette(h.id)).toHaveLength(5)
    expect(palette(h.id,true)).toHaveLength(5)
  }
})
it('envolve o matiz em 360°, prioriza a cor mais próxima e limita a luz',()=>{
  const base=[0xff3000,0xff0000,0x00ff00,0x0000ff,0x00ffff]
  const alt=[0xffff00,0x0000ff,0xffcccc,0x660000,0xff00ff]
  const pixels=new Uint8ClampedArray([255,0,8,255,255,4,0,255,100,255,100,255,0,0,145,255])
  swapRamps(pixels,base,alt)
  expect([...pixels]).toEqual([0,0,255,255,0,0,255,255,255,229,229,255,41,0,0,255])
})
