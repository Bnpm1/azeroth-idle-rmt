import type {Economy} from '../server/economy'

type Row=Economy['history'][number]
// Only adjacent hunting entries on the same local date are rolled up.
// A purchase, hold or withdrawal always retains its place in the sequence.
const hunt=(row:Row)=>row.action==='hunt'&&Object.keys(row.delta).length===1&&typeof row.delta.gold==='number'
export function ledgerGroups(records:Row[]){
  const groups:{day:string,entries:Row[],total:number}[]=[]
  for(const entry of records){
    const day=new Date(entry.at).toDateString()
    const last=groups.at(-1)
    if(hunt(entry)&&last?.day===day&&hunt(last.entries[0])){
      last.entries.push(entry)
      last.total+=entry.delta.gold
    }else groups.push({day,entries:[entry],total:entry.delta.gold??0})
  }
  return groups
}
