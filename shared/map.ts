import c from './data/azeroth-catalog.json'
export type Position={x:number,y:number}
export type MountStyle={astralMount:boolean,armor:boolean,renown:number,hideAstral:boolean,hideArmor:boolean}
export type Visitor=Position&{id:number,zone:number,name:string,vip:boolean,shiny:boolean,mount?:number,style?:MountStyle,trail?:number,prestige?:number}
export const mapSize={x:1600,y:960}
export const rarities=c.zones.map(z=>[...new Set(z.spawnTable.map(entry=>c.heroes[entry.hero].rarity))])
export const routes=c.zones.map(z=>c.zones.filter(other=>other.id!==z.id&&
  (other.min===z.min||other.min===z.max||other.max===z.min||other.min<z.max&&other.max>z.min)).map(other=>other.id))
