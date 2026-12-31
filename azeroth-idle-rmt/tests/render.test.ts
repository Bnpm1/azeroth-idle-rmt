import {it,expect} from 'vitest'
import {viewport,shake} from '../client/render/core'
it('mantém pixels físicos inteiros quando há espaço e limita tremores',()=>{
  for(const dpr of [1,1.25,1.5,2,3])for(const size of [320,375,480,912,960,1440]){
    const {w,h,css}=viewport(size,dpr)
    expect(css).toBeLessThanOrEqual(size)
    expect(w/h).toBe(16/9)
    expect(Number.isInteger(css*dpr/w)).toBe(true)
  }
  for(let i=-1;i<200;i++)expect(Number.isInteger(shake(i))).toBe(true)
  expect(shake(135)).toBe(0)
})

import {formation} from '../client/render/units'
it('mantém seis posições distintas dentro da arena compacta e da ampla',()=>{
  for(const [w,h] of [[320,180],[480,270]]){
    const slots=Array.from({length:6},(_,i)=>formation(w,h,i,6))
    expect(new Set(slots.map(p=>p.x+','+p.y)).size).toBe(6)
    expect(slots.every(p=>p.x>=24&&p.y>=48&&p.y<h)).toBe(true)
  }
})

import {Feed,type Sample} from '../client/render/feed'
it('deduplica eventos e limita as métricas à última janela',()=>{
  const feed=new Feed()
  for(let i=1;i<=200;i++){
    const sample={beat:{at:i*1000,dealt:12},gold:2,gainedXP:5,kills:1,drops:0,potions:0,attempts:0} as Sample
    feed.add(sample,i*1000)
    feed.add(sample,i*1000)
  }
  expect(feed.samples).toHaveLength(60)
  expect(feed.rates()).toMatchObject({dps:12,gold:7200,xp:18000})
})

import {readFileSync} from 'node:fs'
import rigs from '../client/render/actors.json'
import catalog from '../shared/data/azeroth-catalog.json'
it('distribui todos os quadros nas dimensões de contrato',()=>{
  const png=(file:string,x:number,y:number)=>{
    const data=readFileSync('client/public/pixel/'+file+'.png')
    expect(data.toString('ascii',1,4)).toBe('PNG')
    expect([data.readUInt32BE(16),data.readUInt32BE(20)]).toEqual([x,y])
  }
  expect(Object.keys(rigs).length).toBe(catalog.heroes.length+1)
  for(const {file,size} of Object.values(rigs))for(const suffix of ['','-astral']){
    png(file+suffix,6*size,5*size)
    if(size>=96)png(file+'-ally'+suffix,288,240)
  }
  for(const zone of catalog.zones)png('zone-'+zone.id,512,1350)
  png('portraits',576,768)
  png('effects',512,256)
})

import {chapters} from '../client/Create'
import {execFileSync} from 'node:child_process'
it('preserva os originais e só exibe trios fornecidos da respectiva zona',()=>{
  execFileSync(process.execPath,['scripts/verify-art.mjs'])
  for(const {zone,party} of chapters){
    expect(new Set(party).size).toBe(3)
    for(const id of party){
      expect(catalog.heroes[id].sprite).toBeTruthy()
      expect(catalog.zones[zone].spawnTable.some(row=>row.hero===id)).toBe(true)
    }
  }
})

import {active,allyLife,enemyLife} from '../client/render/timing'
it('sincroniza o HUD e a arena e expira amostras após pausa ou viagem',()=>{
  const feed=new Feed()
  const sample={beat:{zone:1,at:1000,dealt:12,received:30,healed:15},gold:5} as Sample
  feed.add(sample,10)
  const hit=active(sample,1,0)
  expect([299,300,409,410].map(t=>allyLife(40,hit,t))).toEqual([55,25,25,40])
  expect([499,500].map(t=>enemyLife(12,hit,t))).toEqual([12,0])
  expect(active(sample,1,995)).toBeNull()
  expect(active(sample,2,0)).toBeNull()
  expect(feed.rates(5011).gold).toBe(0)
  feed.add({...sample,beat:{...sample.beat,zone:2,at:2000}},1010)
  expect(feed.samples.length).toBe(1)
})

import {cover} from '../client/render/core'
import {matches} from '../client/collection'
import type {Hero} from '../client/session'
it('cobre a abertura em pixels físicos inteiros',()=>{
  for(const [w,h,dpr] of [[390,395,3],[1366,900,1],[1024,768,1.25]]){
    const screen=cover(w,h,dpr)
    expect(screen.css).toBeGreaterThanOrEqual(w)
    expect(screen.css*9/16).toBeGreaterThanOrEqual(h)
    expect(Number.isInteger(screen.css*dpr/screen.w)).toBe(true)
  }
})
it('combina filtros da coleção e exclui ofertas, protegidos e a equipe do ritual',()=>{
  const h={data:{species:0,rarity:0,p:3,total:99,score:7,shiny:true},position:null,locked:0,listed:0} as Hero
  expect(matches(h,{rarity:'0',zone:'0',p:'2',temple:'1',astral:'1',iv:'99'})).toBeTruthy()
  expect(matches(h,{zone:'15'})).toBeFalsy()
  for(const changes of [{locked:1},{listed:1},{position:0}])expect(matches({...h,...changes},{temple:'1'})).toBeFalsy()
})

import {findEntries,regions} from '../client/FieldGuide'
import {portrait} from '../scripts/portraits'
import sharp from 'sharp'
import {anchor,weaponPoint,sockets,launchPoint,offhand,bladeSeparation} from '../client/render/presence'
it('o guia respeita as tabelas locais, incluindo a região e a raridade zero',()=>{
  expect(regions.every(z=>z.length)).toBe(true)
  for(const zone of catalog.zones){
    const entries=findEntries('','',String(zone.id))
    expect(entries.map(h=>h.id).sort()).toEqual(zone.spawnTable.map(r=>r.hero).sort())
    expect(findEntries('','0',String(zone.id))).toEqual(entries.filter(h=>!h.rarity))
  }
  expect(findEntries(' jÁina ','','').map(h=>h.id)).toEqual([77])
  expect(findEntries('jaina','','0')).toEqual([])
})
it('recorta um retrato com fundo transparente e bordas opacas nas duas escalas',async()=>{
  for(const size of [96,144]){
    const {data,info}=await sharp(await portrait(catalog.heroes[77].sprite!,size)).raw().toBuffer({resolveWithObject:true})
    expect([info.width,info.height,info.channels]).toEqual([size,size,4])
    expect(new Set(data.filter((_,i)=>i%4===3))).toEqual(new Set([0,255]))
  }
})
it('inverte as origens dos ataques e amplia as de chefes',()=>{
  expect(anchor(77,true)).toEqual({x:-21,y:-45})
  expect(anchor(80,true)).toEqual({x:-40,y:-58})
  expect(anchor(80,false)).toEqual({x:20,y:-29})
})

it('reserva altura para controles sem perder a escala inteira',()=>{
  expect(viewport(960,1,338).css).toBe(480)
  expect(viewport(960,1,650).css).toBe(960)
  for(const dpr of [1,1.25,1.5,2,3]){
    const {css,w}=viewport(975,dpr,360)
    expect(css*9/16).toBeLessThanOrEqual(360)
    expect(Number.isInteger(css*dpr/w)).toBe(true)
  }
})

it('aproxima a batalha sem redimensionar o guia ou recortar a arena ampla',()=>{
  expect(viewport(664,1,373,true)).toEqual({w:320,h:180,css:640})
  expect(viewport(664,1,373).w).toBe(480)
  expect(viewport(960,1,540,true).css).toBe(960)
  expect(viewport(640,1,180,true).css).toBe(320)
})

import {cadence,gesture,idleLift,pose} from '../client/render/motion'
import {breakPoint,raid} from '../client/render/raid'
import {signature} from '../client/render/signatures'
import type {Surface} from '../client/render/core'

it('coreografa o catálogo e o recruta em pixels inteiros, com retorno ao repouso',()=>{
  const styles=new Set<string>()
  for(const id of [-1,...catalog.heroes.map(h=>h.id)]){
    styles.add(gesture(id))
    expect(cadence(id)).toBeGreaterThan(100)
    expect(pose(id,0)).toEqual({x:0,y:0})
    expect(pose(id,1.65)).toEqual({x:0,y:0})
    expect(pose(id,1).x).toBeGreaterThan(0)
    for(const t of [.15,.28,.53,.71,1,1.32]){
      const {x,y}=pose(id,t)
      expect([x,y,idleLift(id,t*1000)].every(Number.isInteger)).toBe(true)
      expect(pose(id,t,true).x+x).toBe(0)
    }
  }
  expect(styles.size).toBe(9)
})

it('marca uma ruptura por travessia e respeita movimento reduzido',()=>{
  expect(breakPoint(100,76,100)).toBe(false)
  expect(breakPoint(76,75,100)).toBe(true)
  expect(breakPoint(75,74,100)).toBe(false)
  expect(breakPoint(24,0,100)).toBe(true)
  const reduced={mode:'Reduzido'} as Surface
  raid(reduced,80,false,245,120,120,115,200,true,true)
  signature(reduced,77,false,90,100,220,105,.5)
})

import {articulate,joints} from '../scripts/joints'
import {actionFrame,celOffset} from '../client/render/atlas'
it('exige articulações para toda arte fornecida e respeita as fases do golpe',()=>{
  expect(Object.keys(joints).map(Number)).toEqual(catalog.heroes.filter(h=>h.sprite).map(h=>h.id))
  for(const id of Object.keys(joints).map(Number)){
    for(const row of [1,2]){
      expect([0,.99,1,1.37].map(t=>actionFrame(id,0,row,t))).toEqual([4,11,12,15])
    }
    expect(actionFrame(id,0,3,.1)).toBe(16)
    expect(actionFrame(id,0,3,.9)).toBe(19)
  }
})

it('gera quadros normais e astrais com os mesmos contornos e pés ancorados',async()=>{
  const source=await portrait(catalog.heroes[80].sprite!,96)
  const still=await sharp(source).raw().toBuffer()
  const decode=async (astral:boolean)=>sharp(await articulate(source,80,astral)).raw().toBuffer({resolveWithObject:true})
  const normal=await decode(false),astral=await decode(true)
  expect([normal.info.width,normal.info.height]).toEqual([448,560])
  expect(normal.data.equals(astral.data)).toBe(false)
  expect(normal.data.every((value,i)=>i%4!==3||value===astral.data[i])).toBe(true)
  const crop=(frame:number)=>sharp(normal.data,{raw:normal.info}).extract({
    left:frame%4*112+8,top:Math.floor(frame/4)*112+8,width:96,height:96
  }).raw().toBuffer()
  const idle=await crop(0),raise=await crop(6)
  // Lossless WebP may change RGB under fully transparent pixels.
  const samePixels=(a:Buffer,b:Buffer)=>a.every((v,i)=>v===b[i]||(i%4!==3&&a[i|3]===0&&b[i|3]===0))
  expect(samePixels(idle,still)).toBe(true)
  expect(samePixels(raise,idle)).toBe(false)
  expect(samePixels(raise.subarray(-96*4*8),idle.subarray(-96*4*8))).toBe(true)
  const lead=await sharp(await articulate(await portrait(catalog.heroes[80].sprite!,144),80,false)).metadata()
  expect([lead.width,lead.height]).toEqual([672,168])
},20000)

import {swipeStep} from '../client/swipe'
import {followThrough,hasSwing} from '../client/render/signatures'
it('preserva toques e rolagem vertical ao navegar por gestos',()=>{
  expect(swipeStep(13,1)).toBe(0)
  expect(swipeStep(58,31)).toBe(0)
  expect(swipeStep(-73,15)).toBe(1)
  expect(swipeStep(94,-8)).toBe(-1)
})
it('limita o rastro ao golpe e mantém a grade inteira',()=>{
  const pixels:number[]=[]
  const ctx={save(){},restore(){},fillRect(...args:number[]){pixels.push(...args)}}
  for(const mode of ['Reduzido','Econômico','Compacto'] as const){
    const surface={ctx,mode} as unknown as Surface
    for(const phase of [.1,1.48])followThrough(surface,85,false,88,88,phase,1)
    expect(pixels.length).toBe(0)
    followThrough(surface,85,false,88,88,.92,-1,2)
    if(mode!=='Compacto')expect(pixels.length).toBe(0)
  }
  expect(pixels.length).toBeGreaterThan(0)
  expect(pixels.every(Number.isInteger)).toBe(true)
})

it('distingue a trajetória de cada personagem com arte fornecida',()=>{
  const heroes=catalog.heroes.filter(h=>h.sprite)
  const tracks=heroes.map(h=>[.25,.5,.75,1,1.25].map(t=>pose(h.id,t)))
  expect(new Set(tracks.map(track=>JSON.stringify(track))).size).toBe(heroes.length)
})

import {emblems,flourish} from '../client/render/emblems'
it('atribui uma silhueta de efeito própria a cada espécie e ao recruta',()=>{
  expect(emblems.length).toBe(catalog.heroes.length+1)
  expect(new Set(emblems.map(e=>JSON.stringify(e.points))).size).toBe(emblems.length)
  const coords:number[]=[]
  const surface={mode:'Compacto',ctx:{
    save(){},restore(){},scale(){},translate(...xy:number[]){coords.push(...xy)},
    fillRect(...xy:number[]){coords.push(...xy)}
  }} as unknown as Surface
  for(let id=-1;id<catalog.heroes.length;id++){
    for(let frame=0;frame<6;frame++)flourish(surface,id,'#fff',32,48,-1,frame/6)
  }
  expect(coords.length).toBeGreaterThan(0)
  expect(coords.every(Number.isInteger)).toBe(true)
  for(const mode of ['Reduzido','Econômico'] as const)flourish({mode} as Surface,80,'#fff',32,48,1,.5)
})
it('exibe os 12 quadros de ataque e 4 de impacto em ordem, sem ultrapassar a folha',()=>{
  for(const row of [1,2,3]){
    const frames=new Set<number>()
    for(let i=0;i<(row===3?100:138);i++)frames.add(actionFrame(77,0,row,i/100))
    expect([...frames]).toEqual(row===3?[16,17,18,19]:[4,5,6,7,8,9,10,11,12,13,14,15])
  }
})

import {sheets} from '../scripts/cels'
it('mantém doze poses próprias para cada retrato fornecido',()=>{
  const ids=catalog.heroes.filter(h=>h.sprite).map(h=>h.id)
  expect(Object.keys(sheets).map(Number)).toEqual(ids)
  const sequences=ids.map(id=>{
    const [pitch,arm,legs,off,light]=sheets[id]
    expect(light.every(n=>Number.isInteger(n)&&n>=0&&n<96)).toBe(true)
    const poses=pitch.map((p,i)=>[p,arm[i],legs[i],off[i]].join(','))
    expect(new Set(poses).size).toBe(12)
    return poses.join('|')
  })
  expect(new Set(sequences).size).toBe(ids.length)
})

import {layers,cutLayers} from '../scripts/depth'
it('separa o membro próximo e recompõe a superfície oculta dos 44 retratos sem alterar a fonte',async()=>{
  const heroes=catalog.heroes.filter(h=>h.sprite)
  expect(Object.keys(layers).map(Number)).toEqual(heroes.map(h=>h.id))
  for(const h of heroes){
    const original=await sharp(await portrait(h.sprite!,96)).ensureAlpha().raw().toBuffer()
    const before=Buffer.from(original)
    const {cut,base}=cutLayers(original,h.id,1)
    expect(cut.some(v=>v===1),h.name).toBe(true)
    expect(cut.some((v,i)=>v===1&&base[i*4+3]===255),h.name).toBe(true)
    expect(original.equals(before)).toBe(true)
    expect(layers[h.id][6]).toHaveLength(12)
  }
},30000)

it('mantém a ponta do cajado de Jaina dentro de cada célula',async()=>{
  const source=await portrait(catalog.heroes[77].sprite!,96)
  const alpha=await sharp(await articulate(source,77,false)).extractChannel('alpha').raw().toBuffer()
  const touchesEdge=(n:number)=>n%112<2||n%112>=110
  expect(alpha.some((a,i)=>a&&(touchesEdge(i%448)||touchesEdge(Math.floor(i/448))))).toBe(false)
})

import {encodeSheet,sheetPath,cellSize} from '../scripts/studio/atlas'
import {atlasUrl,finaleUrl,passageUrl} from '../client/render/atlas'
it('preserva o endereço das duas animações e rejeita heróis sem folha',()=>{
  expect(atlasUrl(77,false)).toBe('/gallery/77-cel.webp')
  expect(atlasUrl(77,true,true)).toBe('/gallery/77-astral-motion.webp')
  expect(()=>sheetPath(-1,false)).toThrow()
})

it('empacota os PNG de combate sem modificar nenhum pixel',async()=>{
  const heroes=catalog.heroes.filter(h=>h.sprite)
  expect(heroes).toHaveLength(44)
  for(const {id} of heroes)for(const astral of [false,true]){
    const source=await sharp(sheetPath(id,astral)).ensureAlpha().raw().toBuffer()
    const encoded=await sharp(await encodeSheet(id,astral)).ensureAlpha().raw().toBuffer()
    expect(encoded.equals(source),sheetPath(id,astral)).toBe(true)
  }
},60000)

it('mantém 20 silhuetas distintas por herói, com margem e contornos iguais nas duas paletas',async()=>{
  const size=cellSize
  for(const {id,sprite} of catalog.heroes)if(sprite){
    const [normal,astral]=await Promise.all([false,true].map(mode=>sharp(sheetPath(id,mode)).raw().toBuffer()))
    const outlines=new Set<string>()
    for(let f=0;f<20;f++){
      const alpha=Buffer.alloc(size*size)
      let different=false,fine=0
      for(let y=0;y<size;y++)for(let x=0;x<size;x++){
        const off=((Math.floor(f/4)*size+y)*4*size+(f%4)*size+x)*4
        const a=normal[off+3]
        if(a!==astral[off+3]||a&&(a!==255||!x||!y||x===size-1||y===size-1)){
          throw Error('Contorno inválido '+sprite+' '+f+' '+x+','+y)
        }
        alpha[y*size+x]=a
        const pixel=normal.readUInt32BE(off)
        if(pixel!==astral.readUInt32BE(off))different=true
        if(x%2===0&&pixel!==normal.readUInt32BE(off+4))fine++
      }
      expect(different,sprite+' '+f).toBe(true)
      expect(fine,sprite+' '+f).toBeGreaterThan(100)
      outlines.add(alpha.toString('base64'))
    }
    expect(outlines.size,sprite).toBe(20)
  }
})

it.each(catalog.heroes.flatMap(h=>h.sprite ? [[h.id,h.sprite] as const] : []))('confere os 24 quadros de %i (%s) com os pixels indexados nas duas paletas',async(id,sprite)=>{
  const dir='art/cels/'+sprite+'/'
  const palette=(lines:string[])=>new Map(lines.map(line=>{
    const [index,color]=line.split(' c ')
    return [index,color==='None'?0:parseInt(color.slice(1)+'ff',16)] as const
  }))
  const astral=palette(readFileSync(dir+'astral.pal','utf8').trim().split('\n'))
  const pair=(path:(mode:boolean)=>string)=>Promise.all([false,true].map(mode=>sharp(path(mode)).ensureAlpha().raw().toBuffer()))
  const atlas=await pair(mode=>sheetPath(id,mode))
  const passage=await pair(mode=>'client/public'+passageUrl(id,mode))
  const finales=await pair(mode=>'client/public'+finaleUrl(id,mode))
  for(let frame=0;frame<24;frame++){
    const sheets=frame<20?atlas:frame%2?finales:passage
    const width=sheets===finales?224:448
    const cell=frame<20?frame:(Math.floor((frame-20)/2))+(sheets===passage?2:0)
    const file=dir+String(frame).padStart(2,'0')+'.xpm'
    const [header,...lines]=Array.from(readFileSync(file,'utf8').matchAll(/^"([^"]+)"/gm),m=>m[1])
    expect(header).toBe('112 112 29 1')
    const normal=palette(lines.splice(0,29))
    expect(lines).toHaveLength(112)
    for(const [y,row] of lines.entries()){
      expect(row.length).toBe(112)
      const offset=((Math.floor(cell/4)*112+y)*width+cell%4*112)*4
      for(let x=0;x<112;x++){
        const index=row[x],pos=offset+4*x
        if(sheets[0].readUInt32BE(pos)!==normal.get(index)||sheets[1].readUInt32BE(pos)!==astral.get(index)){
          throw Error('Divergência em '+file+' ('+x+','+y+')')
        }
      }
    }
  }
})

import {hitAt,healAt,strikeAt} from '../client/render/timing'
it('recorta as bordas da prévia estreita sem comprimir o mapa',()=>{
  expect(viewport(302,1)).toEqual({w:320,h:180,css:320})
  for(const dpr of [1,1.25,1.5,2,3]){
    const {css,w}=viewport(302,dpr)
    expect(css*dpr/w).toBeCloseTo(Math.round(css*dpr/w))
  }
})
it('preserva o contato e a antecipação com fases diferentes do relógio de vídeo',()=>{
  expect(hitAt).toBeLessThan(healAt)
  expect(healAt).toBeLessThan(strikeAt)
  for(const mode of ['Compacto','Econômico'] as const){
    const period=1000/(mode==='Compacto'?30:15)
    for(const duration of [225,hitAt,500])for(let offset=0;offset<period;offset+=3){
      const frames=new Set<number>()
      for(let t=offset;t<duration*1.38;t+=period)frames.add(actionFrame(91,0,2,t/duration,mode))
      expect(frames.has(12)).toBe(true)
      expect([...frames].filter(n=>n<12).length).toBeGreaterThanOrEqual(3)
    }
  }
})

import {credits,shortAmount} from '../client/amount'
it('separa a abreviação do HUD dos centavos exatos da carteira',()=>{
  expect(shortAmount(12345)).toBe('12.345')
  expect(shortAmount(3.2,true)).toBe('3,20')
  expect(shortAmount(123456789)).toMatch(/^123\s*mi/i)
  expect(shortAmount(-123456789)).toBe('-'+shortAmount(123456789))
  expect(credits.format(1234567.89)).toBe('1.234.567,89')
})

import {omen,fracture,bossEntrance} from '../client/render/raid'
it('distingue os 13 ataques de chefe e conserva a grade e o contexto',()=>{
  const patterns=new Set<string>()
  for(const [key,rig] of Object.entries(rigs)){
    if(rig.size<80)continue
    const id=Number(key),marks:number[][]=[]
    let depth=0
    const ctx={save(){depth++},restore(){depth--},fillRect(...v:number[]){marks.push(v)}}
    const s={ctx,w:320,h:180,mode:'Compacto'} as unknown as Surface
    for(const phase of [.3,.8,1.2])omen(s,id,false,243,120,118,115,phase)
    expect(marks.length).toBeGreaterThan(0)
    patterns.add(JSON.stringify(marks))
    bossEntrance(s,id,false,243,120,135)
    fracture(s,id,true,243,120,180,true)
    expect(marks.flat().every(Number.isInteger)).toBe(true)
    expect(depth).toBe(0)
    expect(marks.length).toBeLessThan(1800)
  }
  expect(patterns.size).toBe(13)
})
it('interrompe os efeitos do chefe ao expirar e em movimento reduzido',()=>{
  for(const mode of ['Reduzido','Compacto'] as const){
    const s={mode} as Surface,expired=mode==='Compacto'
    omen(s,80,false,0,0,0,0,expired?1.8:1)
    bossEntrance(s,80,false,0,0,expired?460:100)
    fracture(s,80,false,0,0,expired?430:100,true)
    fracture(s,80,false,0,0,expired?210:100,false)
  }
})
it('reserva a altura de um retrato entre linhas e deixa as barras visíveis',()=>{
  for(const [w,h] of [[320,180],[480,270]]){
    const team=Array.from({length:6},(_,i)=>formation(w,h,i,6))
    for(const {x,y} of team){
      expect(x).toBeGreaterThan(28)
      expect(y-52).toBeGreaterThan(0)
      expect(y+12).toBeLessThan(h)
    }
    expect(team[2].y-team[0].y).toBeGreaterThanOrEqual(48)
    expect(team[0].x-team[3].x).toBeGreaterThanOrEqual(56)
  }
})

import {focusViewport,nextPaint} from '../client/render/core'
import {rhythm,drawingTime} from '../client/render/rhythm'
import {drawPose} from '../client/render/atlas'
it('mantém a cadência da arena ampliada em telas de 60 a 144 Hz',()=>{
  for(const hz of [60,90,120,144])for(const fps of [8,15,30,60]){
    let due=-Infinity,count=0
    for(let i=0;i<hz*10;i++){
      const next=nextPaint(1000*i/hz,due,fps)
      if(next!==due)count++
      due=next
    }
    expect(Math.abs(count-10*fps)).toBeLessThanOrEqual(1)
  }
  for(const dpr of [1,2,3])for(const [width,height] of [[320,310],[844,276],[1366,528]]){
    const {w,css}=focusViewport(width,height,dpr)
    expect(Number.isInteger(css*dpr/w)).toBe(true)
    expect(css).toBeLessThanOrEqual(Math.min(width,height*16/9))
  }
})
it('preserva o contato e as 20 poses das 44 sequências no Guia',()=>{
  const heroes=catalog.heroes.filter(h=>h.sprite)
  expect(new Set(heroes.map(h=>JSON.stringify(rhythm(h.id)))).size).toBe(44)
  for(const {id} of heroes){
    expect(rhythm(id)).toBeDefined()
    const times=Array.from({length:101},(_,i)=>drawingTime(id,i/100))
    expect(times.every((t,i)=>i===0?t===0:t>times[i-1])).toBe(true)
    expect(times[100]).toBe(1)
    for(const duration of [660,1980]){
      const frames=new Set<number>()
      for(let ms=0;ms<duration*1.38;ms++)frames.add(actionFrame(id,ms,1,ms/duration,'Compacto'))
      expect([...frames]).toEqual(Array.from({length:12},(_,i)=>i+4))
      expect(actionFrame(id,duration,1,1,'Compacto')).toBe(12)
    }
    const read:number[]=[]
    const ctx={drawImage(_:unknown,x:number,y:number){read.push((x+4*y)/112)}}
    for(let i=0;i<20;i++)drawPose({ctx,mode:'Reduzido'} as unknown as Surface,{} as HTMLImageElement,id,0,0,1,i)
    expect(read).toEqual(Array.from({length:20},(_,i)=>i))
  }
})

it('mantém o apoio imóvel durante todo o desenho de impacto dos 44 ataques',()=>{
  const heroes=catalog.heroes.filter(h=>h.sprite)
  expect(heroes).toHaveLength(44)
  for(const {id} of heroes)for(const mode of ['Completo','Compacto','Econômico'] as const){
    for(const span of [225,300,500,660,1980]){
      const contact=pose(id,1,false,mode,span)
      for(let ms=0;ms<span*.65;ms+=7){
        const t=1+ms/span
        const frame=actionFrame(id,ms,1,t,mode,span)
        if(frame===12)expect(pose(id,t,false,mode,span)).toEqual(contact)
        if(t>=1.63)expect(frame).toBe(15)
      }
      expect(pose(id,1.65,true,mode,span).y).toBe(0)
    }
  }
})

it('reserva os dois intermediários da recuperação rápida quando cabem no relógio',()=>{
  for(const mode of ['Completo','Compacto','Econômico'] as const){
    const tick=1000/(mode==='Completo'?60:mode==='Compacto'?30:15)
    for(const span of [225,300,500]){
      if(span*.45<3*tick)continue
      for(let offset=0;offset<tick;offset+=3){
        const frames=new Set<number>()
        for(let t=offset;t<span*.65;t+=tick)frames.add(actionFrame(82,t,1,1+t/span,mode,span))
        expect([...frames]).toEqual([12,13,14,15])
      }
    }
  }
})

it('ancora a arma em pixels visíveis durante repouso, ataque e retorno',async()=>{
  const ids=catalog.heroes.filter(h=>h.sprite).map(h=>h.id)
  expect(Object.keys(sockets).map(Number)).toEqual(ids)
  for(const id of ids){
    expect(sockets[id]).toHaveLength(16)
    const alpha=await sharp(sheetPath(id,false)).extractChannel('alpha').raw().toBuffer()
    for(let frame=0;frame<16;frame++){
      const {x,y}=weaponPoint(id,false,frame)
      const scale=id>=80||id===66?2:1
      expect(weaponPoint(id,true,frame)).toEqual({x:-x*scale,y:y*scale})
      const col=frame%4*112+56+x*2-celOffset(id,frame)
      const row=Math.floor(frame/4)*112+104+y*2
      expect(alpha[row*448+col],id+' quadro '+frame).toBe(255)
      const palm=weaponPoint(id,false,frame,true)
      const offset=2*((palm.y-y)*448+palm.x-x)
      expect(alpha[row*448+col+offset],id+' magia '+frame).toBe(255)
    }
  }
})

it('encerra o rastro na arma do quadro exibido inclusive com espelhamento',()=>{
  for(const id of Object.keys(sockets).map(Number)){
    for(const enemy of [false,true]){
      const scale=enemy&&(id>=80||id===66)?2:1
      for(const frame of [8,9,10,11,12,13,14]){
        let last:number[]=[]
        const ctx={save(){},restore(){},fillRect(x:number,y:number){last=[x,y]}}
        followThrough({mode:'Completo',ctx} as unknown as Surface,id,false,100,120-23*scale,1,enemy?-1:1,scale,frame)
        const point=weaponPoint(id,enemy,frame)
        expect(last,id+' quadro '+frame).toEqual([100+point.x,120+point.y])
      }
    }
  }
})

it('projeta o disparo a partir da pose de soltura nas três cadências',()=>{
  for(const id of Object.keys(sockets).map(Number)){
    for(const mode of ['Completo','Compacto','Econômico'] as const){
      for(const span of [225,500,660]){
        for(const enemy of [false,true]){
          const release=enemy?.25:.44
          let lo=0,hi=1
          for(let i=0;i<40;i++){
            const mid=(lo+hi)/2
            if(drawingTime(id,mid)<release)lo=mid
            else hi=mid
          }
          const frame=actionFrame(id,0,1,hi,mode,span)
          const hand=weaponPoint(id,enemy,frame,true),step=pose(id,hi,enemy,mode,span)
          expect(launchPoint(id,enemy,mode,span,release),id+' '+mode).toEqual({x:hand.x+step.x,y:hand.y+step.y})
        }
      }
    }
  }
})

it('registra os 24 desenhos sem deslocar o repouso inicial ou o contato',()=>{
  for(const id of Object.keys(sockets).map(Number)){
    const shifts=Array.from({length:24},(_,frame)=>celOffset(id,frame))
    expect(shifts.every(x=>Math.abs(x)<=6&&Number.isInteger(x/2))).toBe(true)
    expect(shifts[0]).toBe(0)
    expect(shifts[12]).toBe(0)
    const ctx={drawImage(...args:unknown[]){positions.push(args[5] as number)}}
    const positions:number[]=[]
    const image={} as HTMLImageElement
    for(let frame=0;frame<24;frame++){
      drawPose({ctx,mode:'Completo'} as unknown as Surface,image,id,1,.5,.5,frame,500,{} as HTMLImageElement,{} as HTMLImageElement)
    }
    expect(positions).toEqual(shifts.map(x=>-28+x/2))
  }
})

it('acompanha as duas armas nos dois lados do combate, inclusive durante cruzamentos',async()=>{
  expect(Object.keys(offhand).map(Number)).toEqual([40,42,43,55,67,85])
  for(const id of Object.keys(offhand).map(Number)){
    const pair=offhand[id]!
    expect(pair).toHaveLength(16)
    const alpha=await sharp(sheetPath(id,false)).extractChannel('alpha').raw().toBuffer()
    for(const [frame,[x,y]] of pair.entries()){
      const pos=(Math.floor(frame/4)*112+y)*448+frame%4*112+x
      expect(alpha[pos],id+' secundária '+frame).toBe(255)
      expect(pair[frame]).not.toEqual(sockets[id]![frame])
      if(frame<6)continue
      for(const enemy of [true,false]){
        const scale=enemy&&id===85?2:1
        const pixels:number[][]=[]
        const ctx={save(){},restore(){},fillRect(a:number,b:number){pixels.push([a,b])}}
        followThrough({ctx,mode:'Completo'} as unknown as Surface,id,false,100,120-23*scale,1,enemy?-1:1,scale,frame)
        for(const secondary of [true,false]){
          const tip=weaponPoint(id,enemy,frame,false,secondary)
          expect(pixels).toContainEqual([100+tip.x,120+tip.y])
        }
      }
    }
    for(const enemy of [true,false]){
      const release=enemy?.25:.44
      const delta=bladeSeparation(id,enemy,'Completo',500,release)!
      const pixels:number[][]=[]
      const ctx={fillRect(x:number,y:number){pixels.push([x,y])}}
      signature({ctx,mode:'Completo'} as unknown as Surface,id,false,80,70,180,45,0,delta)
      expect(pixels).toEqual([[80,70],[80+delta.x,70+delta.y]])
    }
  }
})

it('recolhe o braço em ordem e diferencia a adaga de Garona do martelo de Muradin',()=>{
  for(const span of [500,660,1980]){
    const duration=(id:number,mode:'Completo'|'Compacto')=>{
      const frames=Array.from({length:Math.floor(span*.64)},(_,ms)=>
        actionFrame(id,ms,1,1+ms/span,mode,span))
      expect([...new Set(frames)]).toEqual([12,13,14,15])
      return frames.filter(f=>f===13).length
    }
    for(const mode of ['Completo','Compacto'] as const){
      for(const id of Object.keys(sockets).map(Number))duration(id,mode)
      expect(duration(57,mode)).toBeGreaterThan(duration(42,mode))
    }
  }
})

it('mantém o arco dos golpes pesados espelhado e ancorado nas duas paletas',()=>{
  expect(hasSwing(75,true)).toBe(true)
  expect(hasSwing(75,true,true)).toBe(false)
  expect(hasSwing(77,true)).toBe(false)
  for(const id of [57,70,71,75])for(const astral of [true,false]){
    const trace=(dir:1|-1)=>{
      const points:number[][]=[]
      const ctx={save(){},restore(){},fillRect(x:number,y:number){points.push([x,y])}}
      followThrough({ctx,mode:'Completo'} as unknown as Surface,id,astral,100,77,1,dir,1,12)
      return points
    }
    const right=trace(1)
    expect(trace(-1)).toEqual(right.map(([x,y])=>[200-x,y]))
    const tip=weaponPoint(id,false,12)
    expect(right.at(-1)).toEqual([100+tip.x,100+tip.y])
    const start=weaponPoint(id,false,10),mid=weaponPoint(id,false,11)
    expect(Math.max(...right.map(([x])=>x))).toBeGreaterThan(100+Math.max(start.x,mid.x,tip.x))
  }
})

it('distingue a estocada de Greymane dos cortes e acompanha a ponta da espada na escala de chefe',()=>{
  for(const id of [51,56,69,80]){
    for(const enemy of [false,true]){
      const scale=enemy&&id===80?2:1
      for(const frame of [9,10,11,12]){
        const points:number[][]=[]
        const ctx={save(){},restore(){},fillRect(x:number,y:number){points.push([x,y])}}
        followThrough({ctx,mode:'Completo'} as unknown as Surface,id,false,160,150-23*scale,1,enemy?-1:1,scale,frame)
        const tip=weaponPoint(id,enemy,frame)
        expect(points.at(-1)).toEqual([160+tip.x,150+tip.y])
        expect(points.every(([x,y])=>Number.isInteger(x)&&Number.isInteger(y))).toBe(true)
        if(frame===12){
          const y=points.map(p=>p[1])
          const span=Math.max(...y)-Math.min(...y)
          if(id===56)expect(span).toBeLessThan(16*scale)
          else expect(span).toBeGreaterThan(30*scale)
        }
      }
    }
  }
})
