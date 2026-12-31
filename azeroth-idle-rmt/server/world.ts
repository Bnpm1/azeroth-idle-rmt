import {priority} from '../shared/discoveries'
import {missions,perks,store} from './perks'
import type {DB} from './db'
import {b,c,readSoul,encounter,fight,initial,awardXP,killGold,capture,starter,stats,type Impact,type Hero,type Soul,type Hunt} from './combat'
import {audit,check,getPass,savePass,policy,seasonAt,move} from './ledger'
export {check,RuleError} from './ledger'

export function addHero(db:DB,user:number,data:Soul,level=1){
  const recruit=data.species<0
  return Number(db.prepare('INSERT INTO heroes(user,data,hp,position,locked) VALUES(?,?,?,?,?)')
    .run(user,JSON.stringify(data),stats(data,level)[0],recruit?0:null,Number(recruit)).lastInsertRowid)
}
export function roster(db:DB,user:number,active=false){
  return db.prepare<[number],Omit<Hero,'data'>&{data:string}>(`SELECT h.*,EXISTS(SELECT 1 FROM auctions WHERE item=h.id) listed
    FROM heroes h WHERE user=? ${active?'AND position IS NOT NULL':''} ORDER BY position IS NULL,position,id`).all(user)
    .map(row=>({...row,data:readSoul(row.data)}))
}
type Beat=Impact & {at:number,zone:number,enemy:NonNullable<Hunt['enemy']>}
export class World {
  state:Hunt
  version:number
  constructor(readonly db:DB,readonly user:number,readonly now:number){
    check(db.inTransaction)
    const row=db.prepare<[number],{state:string,version:number}>('SELECT * FROM hunts WHERE user=?').get(user)
    this.state=row?JSON.parse(row.state):initial()
    this.state.minRarity??=0
    this.state.xpDay??=-1
    this.state.dailyKills??=0
    this.version=row?.version??0
    if(!row){
      db.prepare('INSERT INTO hunts(user,state) VALUES(?,?)').run(user,JSON.stringify(this.state))
      audit(db,user,'recruit',{id:addHero(db,user,starter)})
    }
  }
  save(){
    check(this.db.prepare('UPDATE hunts SET state=?,version=version+1 WHERE user=? AND version=?')
      .run(JSON.stringify(this.state),this.user,this.version).changes)
    this.version++
  }
  settle(){
    const {db,user,now,state:s}=this
    const row=db.prepare<[number],{last_ms:number,expires_ms:number|null}>(
      'SELECT last_ms,expires_ms FROM users LEFT JOIN vip ON users.id=vip.user WHERE users.id=?').get(user)!
    const elapsed=Math.floor((now-row.last_ms)/1000)
    const cap=((row.expires_ms??0)>now?b.offlineHours.vip:b.offlineHours.free)*3600
    const seconds=Math.max(0,Math.min(cap,elapsed))
    const report={highlightIds:[] as number[],highlights:[] as Soul[],spent:0,beat:null as Beat|null,elapsed,seconds,cap,gold:0,drops:0,kills:0,gainedXP:0,wipes:0,attempts:0,potions:0}
    if(!seconds)return report
    const start=row.last_ms+(elapsed-seconds)*1000
    const history=db.prepare<[number,number],{at:number,xp:number,drops:number}>(
      'SELECT * FROM event_history WHERE at>? AND at<=? ORDER BY at').all(start,now)
    let event=db.prepare<[number],{xp:number,drops:number}>(
      'SELECT * FROM event_history WHERE at<=? ORDER BY at DESC LIMIT 1').get(start)??{xp:1,drops:1}
    const team=roster(db,user,true).map(h=>({...h,stats:stats(h.data,s.level)}))
    const p=perks(db,user),points=new Map<number,number>()
    const zone=c.zones[s.zone],stock=s.potions[s.potion]
    let count=Number(db.prepare('SELECT count(*) FROM heroes WHERE user=?').pluck().get(user))
    for(let tick=1;tick<=seconds;tick++){
      const time=start+tick*1000
      while(history.length&&history[0].at<=time)event=history.shift()!
      if(s.rest){
        if(!--s.rest){
          for(const h of team)h.hp=h.stats[0]
          s.cooldown=0
          s.last='Equipe recuperada'
        }
        continue
      }
      const level=Math.min(zone.max,s.level)
      const enemy=s.enemy??=encounter(s.zone,level,(row.expires_ms??0)>time,event.drops)
      // Capture only a live step. A catch-up batch is reported as totals.
      const beat:Beat|null=seconds===1&&elapsed===1?{at:time,zone:s.zone,enemy:{...enemy},target:0,received:0,healed:0,dealt:0}:null
      report.beat=beat
      if(!fight(s,team,beat??undefined)){
        if(s.rest)report.wipes++
        continue
      }
      s.enemy=null
      s.kills++
      report.kills++
      s.zoneKills[s.zone]=(s.zoneKills[s.zone]??0)+1
      report.gold+=killGold(level)
      const season=seasonAt(time)
      let gained=policy.killPoints
      for(const m of missions(p,time)){
        p.missions[m.key]=m.count+1
        if(m.targets.includes(m.count+1))gained+=policy.missionXP
      }
      points.set(season,(points.get(season)??0)+gained)
      report.gainedXP+=awardXP(s,team,time,event.xp*(time<p.boost?1+policy.boost:1))
      const stockBefore=s.orbs[s.orb]
      const data=capture(s,enemy,count,policy.bag+p.bag,event.drops)
      report.attempts+=stockBefore-s.orbs[s.orb]
      if(!data||typeof data==='string'){
        s.last=data??'Abate · '+c.heroes[enemy.species].name
        continue
      }
      const id=addHero(db,user,data,s.level)
      audit(db,user,'capture',{time,id,zone:s.zone,orb:s.orb,kill:s.kills,data})
      count++
      report.drops++
      // Preserve exceptional discoveries first, then rank by score within each tier.
      const rank=report.highlights.findIndex(h=>priority(h)<priority(data))
      const slot=rank<0?report.highlights.length:rank
      if(slot<3){
        report.highlights.splice(slot,0,data)
        report.highlightIds.splice(slot,0,id)
        report.highlights.length=report.highlightIds.length=Math.min(3,report.highlights.length)
      }
      s.last='Captura · '+data.name+' · '+data.score.toFixed(2)
    }
    report.potions=stock-s.potions[s.potion]
    for(const h of team)check(db.prepare('UPDATE heroes SET hp=? WHERE user=? AND id=? AND version=?')
      .run(h.hp,user,h.id,h.version).changes)
    db.prepare('UPDATE users SET last_ms=? WHERE id=?').run(row.last_ms+elapsed*1000,user)
    for(const [season,xp] of points){
      const pass=getPass(db,user,season)
      pass.xp+=xp
      savePass(db,user,pass)
    }
    p.missions=Object.fromEntries(missions(p,now).map(m=>[m.key,m.count]))
    store(db,user,p)
    report.spent=report.potions*b.potions[s.potion].cost+report.attempts*b.orbs[s.orb].cost
    if(report.gold)move(db,user,{gold:report.gold},'hunt',s.kills)
    this.save()
    return report
  }
}
