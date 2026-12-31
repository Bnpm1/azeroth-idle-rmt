import {encodeSheet,sheetPath} from './studio/atlas'
import {chapters} from '../client/render/chapters'
import {articulate} from './joints'
import {readFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import {fileURLToPath} from 'node:url'
import sharp from 'sharp'
import type {Plugin} from 'vite'
import catalog from '../shared/data/azeroth-catalog.json'

const root=fileURLToPath(new URL('../',import.meta.url))
const leads=new Set(chapters.map(chapter=>chapter.party[1]))
const combatSheets=new Map<string,{id:number,astral:boolean}>()
const files=new Map<string,{name:string,size:number,id:number,astral:boolean}>()
for(const h of catalog.heroes)if(h.sprite){
  for(const astral of [false,true])combatSheets.set('gallery/'+h.id+(astral?'-astral':'')+'-cel.webp',{id:h.id,astral})
  if(leads.has(h.id))files.set('gallery/'+h.id+'-lead.webp',{name:h.sprite,size:144,id:h.id,astral:false})
  for(const astral of [false,true])files.set('gallery/'+h.id+(astral?'-astral':'')+'-motion.webp',
    {name:h.sprite,size:96,id:h.id,astral})
}

// Apply the matching reviewed silhouette before downsampling. No source writes.
export async function portrait(name:string,size:number){
  const photo=await readFile(root+'public/sprites/'+name+'.png')
  const key=createHash('sha256').update(photo).digest('hex').slice(0,16)
  const mask=sharp(root+'scripts/hero-masks/'+name+'-'+key+'.png')
  const {width,height}=await sharp(photo).metadata()
  const alpha=await mask.greyscale().raw().toBuffer({resolveWithObject:true})
  if(width!==alpha.info.width||height!==alpha.info.height)throw Error('Máscara incompatível com '+name)
  const source=await sharp(photo).removeAlpha().toColourspace('srgb').raw().toBuffer()
  const masked=await sharp(source,{raw:{width,height,channels:3}})
    .joinChannel(alpha.data,{raw:{width,height,channels:1}})
    .raw().toBuffer()
  const pixels=await sharp(masked,{raw:{width,height,channels:4}})
    .resize(size,size,{fit:'contain',position:'bottom',background:'#00000000'})
    .raw().toBuffer()
  for(let i=0;i<pixels.length;i+=4){
    pixels[i+3]=pixels[i+3]>=128?255:0
    for(let j=i;j<i+3;j++)pixels[j]=Math.min(255,Math.round(pixels[j]/8)*8)
  }
  return sharp(pixels,{raw:{width:size,height:size,channels:4}}).webp({lossless:true}).toBuffer()
}
export function portraits():Plugin{
  return {
    name:'reviewed-portraits',
    configureServer(server){
      server.middlewares.use((req,res,next)=>{
        const path=(req.url??'').split('?')[0].slice(1)
        const file=files.get(path),cel=combatSheets.get(path)
        const image=cel?encodeSheet(cel.id,cel.astral):file?
          portrait(file.name,file.size).then(source=>articulate(source,file.id,file.astral)):null
        if(!image)return next()
        image.then(data=>{
          res.setHeader('Content-Type','image/webp')
          res.end(data)
        }).catch(next)
      })
    },
    async generateBundle(){
      for(const [fileName,{id,astral}] of combatSheets){
        this.addWatchFile(sheetPath(id,astral))
        this.emitFile({type:'asset',fileName,source:await encodeSheet(id,astral)})
      }
      // Matching normal and astral entries are consecutive. Only cache one source.
      let previous='',source:Buffer=Buffer.alloc(0)
      for(const [fileName,{name,size,id,astral}] of files){
        const key=name+'-'+size
        if(previous!==key)source=await portrait(name,size)
        previous=key
        this.emitFile({type:'asset',fileName,source:await articulate(source,id,astral)})
      }
    }
  }
}
