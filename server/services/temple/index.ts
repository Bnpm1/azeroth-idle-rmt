import {wardQuote} from '../../../shared/ward'
import {b,readSoul} from '../../combat'
import {check,move} from '../../ledger'
import type {World} from '../../world'

export function sacrifice(w:World,ids:number[],mode:'xp'|'ward',expectedFee?:number){
  const {db,user,now,state}=w,t=b.temple
  check(db.inTransaction&&ids.length===t.count&&new Set(ids).size===t.count,'Selecione dez heróis distintos')
  const ward=mode==='ward'
  const ritual=ward?t.ward:t
  const fee=ward?wardQuote(state.huntIncome,now).fee:t.fee
  if(ward){
    check(state.level===b.levelCap,'A bênção exige nível máximo')
    check(state.wardUntil<=now,'Bênção já ativa')
    check(expectedFee===fee,'O preço da bênção mudou. Confira o valor e confirme novamente.')
  }else check(state.level<b.levelCap,'Nível máximo atingido')
  const until=(ward?now:Math.max(now,state.templeUntil))+ritual.hours*3600000
  if(!ward)check(until<=now+t.maxHours*3600000,'Limite de duração do ritual')
  const find=db.prepare<[number,number],{data:string}>('SELECT data FROM heroes WHERE user=? AND id=?')
  const consume=db.prepare(`DELETE FROM heroes WHERE user=? AND id=? AND locked=0 AND position IS NULL
    AND json_extract(data,'$.species')>=0
    AND NOT EXISTS(SELECT 1 FROM auctions WHERE item=heroes.id)`)
  for(const id of ids){
    const row=find.get(user,id)
    check(row,'Herói indisponível')
    const hero=readSoul(row!.data)
    check(!hero.shiny,'Astrais não podem ser sacrificados')
    check(hero.score>=t.minScore,'Herói com nota insuficiente')
    check(consume.run(user,id).changes,'Herói indisponível')
  }
  move(db,user,{gold:-fee},ward?'temple_ward':'temple',until)
  if(ward)state.wardUntil=until
  else state.templeUntil=until
}
