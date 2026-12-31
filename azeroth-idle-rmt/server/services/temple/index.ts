import {b} from '../../combat'
import {check,move} from '../../ledger'
import type {World} from '../../world'

export function sacrifice(w:World,ids:number[]){
  const {db,user,now,state}=w,t=b.temple
  check(db.inTransaction&&ids.length===t.count&&new Set(ids).size===t.count,'Selecione dez heróis distintos')
  check(state.level<b.levelCap,'Nível máximo atingido')
  const until=Math.max(now,state.templeUntil)+t.hours*3600000
  check(until<=now+t.maxHours*3600000,'Limite de duração do ritual')
  const consume=db.prepare(`DELETE FROM heroes WHERE user=? AND id=? AND locked=0 AND position IS NULL
    AND json_extract(data,'$.species')>=0 AND json_extract(data,'$.score')>=?
    AND NOT EXISTS(SELECT 1 FROM auctions WHERE item=heroes.id)`)
  for(const id of ids)check(consume.run(user,id,t.minScore).changes,'Herói indisponível ou nota insuficiente')
  move(db,user,{gold:-t.fee},'temple',until)
  state.templeUntil=until
}
