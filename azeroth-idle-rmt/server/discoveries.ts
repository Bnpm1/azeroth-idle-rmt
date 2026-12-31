import type {DB} from './db'
import {readSoul} from './combat'
import {z} from 'zod'

// Use the original capture snapshot even after a transfer or temple offering.
export function discoveries(db:DB,user:number,before:number,special:boolean){
  z.number().int().positive().max(Number.MAX_SAFE_INTEGER).parse(before)
  const filter=special?`AND (json_extract(details,'$.data.shiny')=1
    OR json_extract(details,'$.data.p')=5 OR json_extract(details,'$.data.rarity')=5
    OR json_extract(details,'$.data.score')>=8.5)`:''
  const rows=db.prepare<[number,number],{id:number,at_ms:number,details:string}>(`
    SELECT id,at_ms,details FROM transaction_logs
    WHERE user=? AND action='capture' AND id<? ${filter} ORDER BY id DESC LIMIT 21`).all(user,before)
  const entries=rows.slice(0,20).map(row=>{
    const {time,id,zone,data}=JSON.parse(row.details)
    return {at:Number(time??row.at_ms),hero:Number(id),zone:Number(zone),data:readSoul(JSON.stringify(data))}
  })
  return {entries,next:rows.length>20?rows[19].id:null}
}
