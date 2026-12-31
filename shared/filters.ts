import {z} from 'zod'
import type {Soul} from '../server/combat'
const index=z.number().int().nonnegative()
export const filters=z.object({
  rarity:index.max(5),p:index.min(1).max(5),band:index.max(5),nature:index.max(15),
  minTotal:index.max(124),minIV:index.max(31),minScore:z.number().min(0).max(10),shiny:z.boolean()
}).partial().strict()
export type Filters=z.infer<typeof filters>
export function matches(d:Soul|null,f:Filters){
  if(!d)return !Object.values(f).some(v=>v!==undefined)
  return (['rarity','p','band','nature'] as const).every(k=>f[k]===undefined||d[k]===f[k])&&
    d.total>=(f.minTotal??0)&&Math.min(...d.ivs)>=(f.minIV??0)&&d.score>=(f.minScore??0)&&(f.shiny===undefined||d.shiny===f.shiny)
}
