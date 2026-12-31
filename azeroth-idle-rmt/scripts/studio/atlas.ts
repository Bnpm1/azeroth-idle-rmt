import {fileURLToPath} from 'node:url'
import sharp from 'sharp'
import catalog from '../../shared/data/azeroth-catalog.json'

const folder=fileURLToPath(new URL('../../art/combat/',import.meta.url))
const names=new Map(catalog.heroes.filter(h=>h.sprite).map(h=>[h.id,h.sprite]))
export const cellSize=112

export function sheetPath(id:number,astral:boolean){
  const name=names.get(id)
  if(!name)throw Error('Herói sem folha de combate '+id)
  return folder+(astral?'astral/':'normal/')+id+'-'+name+'.png'
}

// The PNG is the master. Only change the lossless container for delivery.
export async function encodeSheet(id:number,astral:boolean){
  const file=sheetPath(id,astral)
  const image=sharp(file)
  const meta=await image.metadata()
  if(meta.format!=='png'||meta.width!==4*cellSize||meta.height!==5*cellSize||!meta.hasAlpha){
    throw Error('Esperado PNG transparente de 448×560 em '+file)
  }
  return image.webp({lossless:true,effort:3}).toBuffer()
}
