import {expect,it} from 'vitest'
import {actionFrame} from '../client/render/atlas'
import {Feed,featured,type Sample} from '../client/render/feed'
import {openDB} from '../server/db'
import {audit} from '../server/ledger'
import {discoveries} from '../server/discoveries'
import {c,soul} from '../server/combat'
import {priority} from '../shared/discoveries'

const actors=c.heroes.filter(h=>h.sprite)
it('retém preparação, soltura, contato e retorno dos 44 em cada cadência',()=>{
  expect(actors).toHaveLength(44)
  for(const {id} of actors){
    for(const [mode,fps] of [['Completo',60],['Compacto',30],['Econômico',15]] as const){
      for(const span of [225,285,300,395,500]){
        const period=1000/fps
        for(let offset=0;offset<period;offset+=3){
          const frames:number[]=[]
          for(let ms=offset;ms<1.65*span;ms+=period)
            frames.push(actionFrame(id,ms,1,ms/span,mode,span))
          let previous=-1
          for(const key of [4,11,12,15]){
            const i=frames.indexOf(key)
            if(i<=previous)throw Error(JSON.stringify({id,mode,span,offset,frames}))
            previous=i
          }
        }
      }
    }
    expect([0,.1,.25,.36,.5,.7].map(t=>actionFrame(id,0,4,t))).toEqual([16,17,18,19,22,23])
    expect(actionFrame(id,0,5,.5)).toBe(21)
    expect(new Set([0,.2,.4,.6,.8,.99].map(t=>actionFrame(id,0,5,t))).size).toBeGreaterThan(2)
  }
})
const genes={p:1,purity:50,ivs:[15,15,15,15],nature:10}
const common=soul(1,false,genes),astral=soul(1,true,genes)
it('mantém a descoberta excepcional durante a revelação sem antecipar o resultado',()=>{
  const feed=new Feed()
  for(const at of [1000,2000,3000,4000,5000])
    feed.add({beat:{at,zone:1},drops:1,highlights:[at===1000?astral:common]} as Sample,at)
  expect(featured(feed,5900)?.beat.at).toBe(1000)
  expect(featured(feed,6000)?.beat.at).toBe(5000)
  expect(featured(feed,8000)).toBeUndefined()
  expect(priority(astral)).toBeGreaterThan(priority(soul(80,false,genes)))
})
it('limita a janela a 60 amostras ao longo de 24 horas simuladas',()=>{
  const feed=new Feed()
  for(let i=1;i<=86400;i++){
    const at=i*1000
    feed.add({beat:{at,zone:15,dealt:100},gold:1,kills:1,drops:0,attempts:0,potions:0,gainedXP:4} as Sample,at)
    if([7200,28800,86400].includes(i)){
      expect(feed.samples).toHaveLength(60)
      expect(feed.rates()).toMatchObject({dps:100,span:60,xp:14400,gold:3600})
    }
  }
})
it('consulta capturas históricas por conta sem depender da Box e pagina sem repetir registros',()=>{
  const db=openDB()
  try{
    for(const i of [1,2])db.prepare("INSERT INTO users(email,hash,last_ms) VALUES(?,'test',0)").run(String(i))
    for(let id=1;id<=21;id++)audit(db,1,'capture',{id,zone:1,time:1000*id,data:id===1?astral:common})
    audit(db,2,'capture',{id:22,zone:2,data:astral})
    const first=discoveries(db,1,Number.MAX_SAFE_INTEGER,false)
    expect(first.entries).toHaveLength(20)
    expect(first.entries[0].hero).toBe(21)
    audit(db,1,'capture',{id:23,zone:0,data:common})
    const last=discoveries(db,1,first.next!,false)
    expect(last.entries).toEqual([{hero:1,zone:1,at:1000,data:astral}])
    expect(discoveries(db,1,Number.MAX_SAFE_INTEGER,true)).toEqual(last)
    expect(discoveries(db,2,Number.MAX_SAFE_INTEGER,true).entries[0].at).toBeGreaterThan(0)
    expect(()=>discoveries(db,1,-1,false)).toThrow()
  }finally{db.close()}
})

import sharp from 'sharp'
import {drawPose,finaleUrl,passageUrl} from '../client/render/atlas'
import type {Surface} from '../client/render/core'
it('lê vitória e derrota em folhas independentes nas duas paletas dos 44',async()=>{
  const original={} as HTMLImageElement,ending={} as HTMLImageElement
  const reads:number[]=[]
  const ctx={drawImage(sheet:HTMLImageElement,x:number,y:number){
    expect(sheet).toBe(ending)
    expect(y).toBe(0)
    reads.push(x)
  }}
  for(const {id} of actors){
    const [normal,astral]=await Promise.all([false,true].map(async shiny=>{
      const sheet=sharp('client/public'+finaleUrl(id,shiny))
      const {data,info}=await sheet.ensureAlpha().raw().toBuffer({resolveWithObject:true})
      expect([info.width,info.height]).toEqual([224,112])
      const cells=[0,112].map(left=>sheet.clone().extract({left,top:0,width:112,height:112}).ensureAlpha().raw().toBuffer())
      const [a,b]=await Promise.all(cells)
      expect(a.equals(b)).toBe(false)
      for(const cell of [a,b]){
        const mask=cell.filter((_,i)=>i%4===3)
        expect(mask.indexOf(255)).toBeGreaterThan(111)
        expect(Math.floor(mask.lastIndexOf(255)/112)).toBe(103)
        expect(mask.some((v,i)=>v&&(i%112===0||i%112===111))).toBe(false)
      }
      return data
    }))
    expect(normal.equals(astral)).toBe(false)
    expect(normal.every((v,i)=>i%4!==3||v===astral[i])).toBe(true)
    reads.length=0
    for(const row of [5,4]){
      drawPose({ctx,mode:'Compacto'} as unknown as Surface,original,id,row,.6,.5,undefined,300,ending)
      drawPose({ctx,mode:'Reduzido'} as unknown as Surface,original,id,0,0,1,row===5?21:23,660,ending)
    }
    expect(reads).toEqual([0,0,112,112])
  }
})

it('exibe preparo, contato, elevação e queda nas duas paletas, sem recortar o apoio',async()=>{
  const atlas={} as HTMLImageElement,passage={} as HTMLImageElement
  for(const {id} of actors){
    const [normal,astral]=await Promise.all([false,true].map(async shiny=>{
      const image=sharp('client/public'+passageUrl(id,shiny))
      const {width,height}=await image.metadata()
      expect([width,height]).toEqual([448,112])
      const masks=new Set<string>()
      for(const left of [0,112,224,336]){
        const mask=await image.clone().extract({left,top:0,width:112,height:112}).extractChannel('alpha').raw().toBuffer()
        expect(mask.indexOf(255)).toBeGreaterThan(111)
        expect(Math.floor(mask.lastIndexOf(255)/112)).toBe(103)
        expect(mask.some((v,i)=>v&&(i%112===0||i%112===111))).toBe(false)
        masks.add(mask.toString('base64'))
      }
      expect(masks.size).toBe(4)
      return image.ensureAlpha().raw().toBuffer()
    }))
    expect(normal.equals(astral)).toBe(false)
    expect(normal.every((v,i)=>i%4!==3||v===astral[i])).toBe(true)
    const reads:number[]=[]
    const ctx={drawImage(src:HTMLImageElement,x:number,y:number){
      expect(src).toBe(passage)
      expect(y).toBe(0)
      reads.push(x)
    }}
    for(const [row,phase,still] of [[1,.99,11],[2,1,12],[5,.2,20],[4,.5,22]]){
      for(const frame of [undefined,still]){
        drawPose({ctx,mode:frame===undefined?'Compacto':'Reduzido'} as unknown as Surface,
          atlas,id,row,phase,1,frame,300,null,passage)
      }
    }
    expect(reads).toEqual([0,0,112,112,224,224,336,336])
  }
})

it('reserva ao menos uma atualização para cada passagem mesmo a 15 FPS',()=>{
  for(const [row,span,transition] of [[5,255,20],[4,380,22],[4,435,22]]){
    for(let offset=0;offset<67;offset++){
      const frames=[]
      for(let ms=offset;ms<span;ms+=1000/15)
        frames.push(actionFrame(80,ms,row,ms/span,'Econômico'))
      expect(frames.indexOf(transition)).toBeGreaterThanOrEqual(0)
      expect(frames.indexOf(transition+1)).toBeGreaterThan(frames.indexOf(transition))
    }
  }
})

it('mantém os contatos idênticos no atlas e na passagem e limita saltos de silhueta',async()=>{
  const cell=112
  for(const {id,sprite} of actors){
    for(const shiny of [false,true]){
      const [atlas,passage]=await Promise.all([
        sharp('art/combat/'+(shiny?'astral':'normal')+'/'+id+'-'+sprite+'.png').ensureAlpha().raw().toBuffer(),
        sharp('client/public'+passageUrl(id,shiny)).ensureAlpha().raw().toBuffer()
      ])
      const stride=4*cell*4
      const row=(image:Buffer,index:number,y:number)=>{
        const start=(Math.floor(index/4)*cell+y)*stride+(index%4)*cell*4
        return image.subarray(start,start+cell*4)
      }
      for(const [column,pose,neighbor] of [[0,11,10],[1,12,13]]){
        const label=sprite+' '+pose+' '+(shiny?'astral':'normal')
        let area=0,reference=0
        for(let y=0;y<cell;y++){
          const contact=row(passage,column,y)
          if(!contact.equals(row(atlas,pose,y)))throw Error('Contato divergente '+label+' linha '+y)
          const other=row(atlas,neighbor,y)
          for(let x=3;x<cell*4;x+=4){
            if(contact[x])area++
            if(other[x])reference++
          }
        }
        // Inclui a arma e os efeitos. A área é uma sentinela para mudanças de escala.
        expect(Math.abs(area/reference-1),label).toBeLessThan(.16)
      }
    }
  }
})
