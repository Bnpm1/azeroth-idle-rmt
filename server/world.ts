import {expeditionUpkeep} from '../shared/upkeep'
import {recordHuntGold} from '../shared/ward'
import {missions,perks,store} from './perks'
import type {DB} from './db'
import {autoRelease,b,c,readSoul,encounter,fight,initial,awardXP,killGold,capture,starter,initialHero,stats,type Hero,type Soul,type Hunt,type BattleEvent} from './combat'
import {audit,check,getPass,savePass,policy,seasonAt,move} from './ledger'
export {check,RuleError} from './ledger'

export function addHero(db:DB,user:number,data:Soul,level=1){
  const recruit=data.species<0||data.recruit===true
  return Number(db.prepare('INSERT INTO heroes(user,data,hp,position,locked) VALUES(?,?,?,?,?)')
    .run(user,JSON.stringify(data),stats(data,level)[0],recruit?0:null,Number(recruit)).lastInsertRowid)
}
export function roster(db:DB,user:number,active=false){
  return db.prepare<[number],Omit<Hero,'data'>&{data:string}>(`SELECT h.*,EXISTS(SELECT 1 FROM auctions WHERE item=h.id) listed
    FROM heroes h WHERE user=? ${active?'AND position IS NOT NULL':''} ORDER BY position IS NULL,position,id`).all(user)
    .map(row=>({...row,data:readSoul(row.data)}))
}
export class World {
  state:Hunt
  version:number
  constructor(readonly db:DB,readonly user:number,readonly now:number,choice?:number){
    check(db.inTransaction)
    const row=db.prepare<[number],{state:string,version:number}>('SELECT * FROM hunts WHERE user=?').get(user)
    this.state=row?JSON.parse(row.state):initial()
    this.state.trainedUntil??=0
    this.state.wardUntil??=0
    this.state.endgameGold??=0
    this.state.legacy??=initial().legacy
    this.state.legacy.workshop??=initial().legacy.workshop
    this.state.huntIncome??={day:-1,current:0,previous:0}
    // A legacy cutoff could permanently release valuable rolls on the new scale.
    if(this.state.scoreVersion!==3){
      if(this.state.scoreVersion!==2||this.state.releaseBelow>b.temple.minScore)this.state.releaseBelow=0
      this.state.scoreVersion=3
    }
    this.state.released??=0
    this.state.auto??=true
    this.state.smart??=false
    this.state.seen??=[]
    this.state.event??=null
    this.state.minRarity??=0
    this.state.xpDay??=-1
    this.state.dailyKills??=0
    this.version=row?.version??0
    if(!row){
      db.prepare('INSERT INTO hunts(user,state) VALUES(?,?)').run(user,JSON.stringify(this.state))
      const hero=choice===undefined?starter:initialHero(choice)
      audit(db,user,'recruit',{id:addHero(db,user,hero),species:hero.species})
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
    const report={elapsed,seconds,cap,gold:0,upkeep:0,drops:0,released:0,kills:0,gainedXP:0,wipes:0,attempts:0,potions:0}
    if(!seconds)return report
    const start=row.last_ms+(elapsed-seconds)*1000
    const history=db.prepare<[number,number],{at:number,xp:number,drops:number}>(
      'SELECT * FROM event_history WHERE at>? AND at<=? ORDER BY at').all(start,now)
    let event=db.prepare<[number],{xp:number,drops:number}>(
      'SELECT * FROM event_history WHERE at<=? ORDER BY at DESC LIMIT 1').get(start)??{xp:1,drops:1}
    const team=roster(db,user,true).map(h=>({...h,stats:stats(h.data,s.level,h.bond)}))
    const p=perks(db,user),points=new Map<number,number>()
    const zone=c.zones[s.zone],stock=s.potions[s.potion]
    let count=Number(db.prepare('SELECT count(*) FROM heroes WHERE user=?').pluck().get(user))
    // Read the species index lazily on the first capture in this settlement.
    let species:Set<number>|undefined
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
      if(!s.auto)break
      const level=Math.min(zone.max,s.level)
      const enemy=s.enemy??=encounter(s.zone,level,(row.expires_ms??0)>time,event.drops)
      const hit:BattleEvent={at:time,target:{id:enemy.species,shiny:enemy.shiny},hp:enemy.hp,max:enemy.max,
        incoming:0,damage:0,heal:0}
      s.event=hit
      const killed=fight(s,team,hit)
      hit.hp=enemy.hp
      if(!killed){
        if(s.rest)report.wipes++
        continue
      }
      s.enemy=null
      s.kills++
      report.kills++
      s.zoneKills[s.zone]=(s.zoneKills[s.zone]??0)+1
      if(s.level===b.levelCap)s.legacy.xp++
      const gold=killGold(level)
      recordHuntGold(s.huntIncome,time,gold)
      report.gold+=gold
      report.upkeep+=expeditionUpkeep(s,s.level,gold)
      const season=seasonAt(time)
      let gained=policy.killPoints
      for(const m of missions(p,time)){
        p.missions[m.key]=m.count+1
        if(m.targets.includes(m.count+1))gained+=policy.missionXP
      }
      points.set(season,(points.get(season)??0)+gained)
      report.gainedXP+=awardXP(s,team,time,event.xp*(time<p.boost?1+policy.boost:1))
      const preferred=s.orb
      if(s.smart&&(enemy.shiny||c.heroes[enemy.species].rarity>=3)){
        s.orb=[3,2].find(i=>s.orbs[i]>0)??preferred
      }
      const used=s.orb
      const stockBefore=s.orbs[used]
      const data=capture(s,enemy,count,policy.bag+p.bag+s.legacy.boxes*b.legacy.boxSlots,event.drops)
      s.orb=preferred
      if(stockBefore>s.orbs[used]){
        report.attempts++
        hit.orb=used
        hit.caught=typeof data==='object'
      }
      if(!data||typeof data==='string'){
        s.last=data??'Abate · '+c.heroes[enemy.species].name
        continue
      }
      hit.target.p=data.p
      if(data.shiny&&!s.seen.includes(data.species))s.seen.push(data.species)
      if(s.releaseBelow>0){
        species??=new Set(db.prepare<[number],{id:number}>(
          "SELECT DISTINCT json_extract(data,'$.species') id FROM heroes WHERE user=?").all(user).map(row=>row.id))
        if(autoRelease(data,s.releaseBelow,species.has(data.species))){
          hit.released=true
          s.released++
          report.released++
          s.last='Liberado · '+data.name+' · '+data.score.toFixed(2)
          audit(db,user,'auto_release',{zone:s.zone,orb:used,kill:s.kills,threshold:s.releaseBelow,data})
          continue
        }
        species.add(data.species)
      }
      const id=addHero(db,user,data,s.level)
      audit(db,user,'capture',{id,zone:s.zone,orb:used,kill:s.kills,data})
      count++
      report.drops++
      s.last='Captura · '+data.name+' · '+data.score.toFixed(2)
    }
    report.potions=stock-s.potions[s.potion]
    for(const h of team)check(db.prepare('UPDATE heroes SET hp=?,battles=battles+? WHERE user=? AND id=? AND version=?')
      .run(h.hp,report.kills,user,h.id,h.version).changes)
    db.prepare('UPDATE users SET last_ms=? WHERE id=?').run(row.last_ms+elapsed*1000,user)
    for(const [season,xp] of points){
      const pass=getPass(db,user,season)
      pass.xp+=xp
      savePass(db,user,pass)
    }
    p.missions=Object.fromEntries(missions(p,now).map(m=>[m.key,m.count]))
    store(db,user,p)
    if(report.gold)move(db,user,{gold:report.gold},'hunt',s.kills)
    if(report.upkeep)move(db,user,{gold:-report.upkeep},'expedition_upkeep',s.kills)
    this.save()
    return report
  }
}
