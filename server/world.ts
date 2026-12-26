import {missions,perks,store,type Perks} from './perks'
import type {DB} from './db'
import {attributes,b,c,curve,gear,heal,pick,receive,strike,type Hero,type Item,type Hit,type Fighter} from './combat'

import {audit,check,getPass,savePass,policy,seasonAt,type Wallet} from './ledger'
export {check,RuleError} from './ledger'
type Job={hero:number,job:number,elapsed:number,ore:number,herbs:number,dust:number,scrolls:number}
type StoredHero=Omit<Hero,'state'>&{state:string}
type StoredItem=Omit<Item,'data'>&{data:string}

export class World {
  perks:Perks
  vip:boolean
  events:{xp:number,drops:number}
  bagCount:number
  heroes:Hero[]
  equipped:Item[]
  wallet:Wallet
  jobs:Job[]
  private points=new Map<number,number>()
  hits:(Hit&{hero:number,mob:string,at:number})[]=[]
  lootCounts=new Map<string,number>()
  gainedXP=0
  drops=0
  gold=0
  constructor(readonly db:DB,readonly user:number,readonly now:number){
    this.perks=perks(db,user)
    this.vip=!!db.prepare('SELECT 1 FROM vip WHERE user=? AND expires_ms>?').get(user,now)
    this.events=db.prepare<[],{xp:number,drops:number}>('SELECT * FROM events').get()!
    this.bagCount=Number(db.prepare('SELECT count(*) FROM inventory WHERE user=?').pluck().get(user))
    this.heroes=db.prepare<[number],StoredHero>('SELECT * FROM heroes WHERE user=?').all(user)
      .map(h=>({...h,state:JSON.parse(h.state)}))
    this.equipped=this.items('AND equipped IS NOT NULL')
    this.wallet=db.prepare<[number],Wallet>('SELECT * FROM wallets WHERE user=?').get(user)!
    this.jobs=db.prepare<[number],Job>('SELECT * FROM professions WHERE hero IN (SELECT id FROM heroes WHERE user=?)').all(user)
  }
  items(filter='',params:number[]=[]):Item[]{
    return this.db.prepare<number[],StoredItem>('SELECT * FROM inventory WHERE user=? '+filter)
      .all(this.user,...params).map(i=>({...i,data:JSON.parse(i.data)}))
  }
  fighter(h:Hero):Fighter{
    return {s:h.state,a:attributes(h,this.equipped.filter(i=>i.equipped===h.id))}
  }
  job(h:Hero){return this.jobs.find(j=>j.hero===h.id)!}
  log(action:string,details:unknown){
    audit(this.db,this.user,action,details)
  }
  add(item:ReturnType<typeof gear>,bound=false){
    this.bagCount++
    this.drops++
    this.lootCounts.set(item.data.name,(this.lootCounts.get(item.data.name)??0)+1)
    return Number(this.db.prepare('INSERT INTO inventory(user,data,slot,binding,bound) VALUES(?,?,?,?,?)')
      .run(this.user,JSON.stringify(item.data),item.slot,bound?'BoP':'BoE',Number(bound)).lastInsertRowid)
  }
  loot(h:Hero,level:number){
    const s=h.state
    const collect=(item:ReturnType<typeof gear>)=>{
      const p=this.perks,score=item.data.stats.reduce((a,v)=>a+v,0)
      const filter=this.vip&&p.mode!=='keep'&&item.data.rarity<=p.rarity&&score<=p.score
      if(item.slot>=0&&item.data.rarity<5&&(filter||this.bagCount>=policy.bag+p.bag)){
        if(filter?p.mode==='salvage':p.pet)this.job(h).dust++
        else this.gold+=b.scrapGold
      }else this.add(item)
    }
    if(++s.pity>=b.pity || Math.random()<b.legendRate){
      s.pity=0
      collect(gear(level,5,0,Math.floor(Math.random()*c.legends.length)))
    } else if(Math.random()<b.mountRate){
      collect({slot:-1,data:{name:pick(c.mounts),rarity:3,tier:0,legend:-1,stats:[]}})
    } else if(Math.random()<b.dropRate){
      let roll=Math.random()*b.rarityWeights.reduce((v,w)=>v+w,0)
      const rarity=b.rarityWeights.findIndex(w=>(roll-=w)<0)
      if(rarity<=0){
        if(this.perks.pet)this.job(h).dust++
        else this.gold+=b.scrapGold
      }
      else collect(gear(level,rarity,rarity===4?Math.ceil(level*c.sets.length/b.levelCap):0))
    }
  }
  work(h:Hero,j:Job,f:ReturnType<World['fighter']>){
    switch(j.job){
      case 0: j.ore+=Math.floor(b.gather*f.a.mining); break
      case 1: j.herbs+=b.gather; break
      case 2:
        if(j.ore>=b.oreCost){
          j.ore-=b.oreCost
          this.add(gear(h.state.level,2))
        }
        break
      case 3:
        if(j.herbs>=b.herbCost && !h.state.buff){
          j.herbs-=b.herbCost
          h.state.buff=b.buffSeconds
          heal(f,b.potionHeal*f.a.hp)
        }
        break
      case 4:
        if(j.dust>=b.scrollDust){
          j.dust-=b.scrollDust
          j.scrolls++
        }
    }
  }
  advance(h:Hero,seconds:number,start=this.now-seconds*1000){
    const s=h.state,z=c.zones[s.zone],j=this.job(h)
    const history=this.db.prepare<[number,number],{at:number,xp:number,drops:number}>(
      'SELECT * FROM event_history WHERE at>? AND at<=? ORDER BY at').all(start,this.now)
    let event=history.length?this.db.prepare<[number],{xp:number,drops:number}>(
      'SELECT * FROM event_history WHERE at<=? ORDER BY at DESC LIMIT 1').get(start)??{xp:1,drops:1}:this.events
    let f=this.fighter(h)
    s.hp=Math.min(s.hp,f.a.hp)
    for(let t=0;t<seconds;t++){
      if(s.buff) s.buff--
      if(++j.elapsed>=b.professionSeconds){
        j.elapsed=0
        this.work(h,j,f)
      }
      if(s.rest){
        if(!--s.rest) s.hp=f.a.hp
        continue
      }
      if(s.delay>=1&&!this.perks.mount){s.delay--;continue}
      const level=Math.min(z.max,s.level)
      const hp=curve(b.mobHp,level)
      if(!s.enemy){
        s.enemy=hp
        s.mob=pick(z.mobs)
      }
      if(t>=seconds-5)f.report=hit=>this.hits.push({...hit,hero:h.id,mob:s.mob,at:start+(t+1)*1000})
      s.enemy=Math.max(0,s.enemy-strike(f,f,s.enemy/hp))
      if(s.enemy){
        receive(f,curve(b.mobAttack,level))
        if(!s.hp){
          s.rest=b.respawn
          s.enemy=0
        }
        continue
      }
      s.kills++
      s.zoneKills??={}
      s.zoneKills[s.zone]=(s.zoneKills[s.zone]??0)+1
      s.delay=this.perks.mount?0:(s.delay??0)+policy.delay
      if(s.kills%policy.wearEvery===0){
        s.durability=Math.max(0,(s.durability??policy.durability)-1)
        if(!s.durability)f=this.fighter(h)
      }
      const time=start+(t+1)*1000,season=seasonAt(time)
      while(history.length&&history[0].at<=time)event=history.shift()!
      for(const m of missions(this.perks,time)){
        this.perks.missions[m.key]=m.count+1
        if(m.targets.includes(m.count+1))this.points.set(season,(this.points.get(season)??0)+policy.missionXP)
      }
      this.points.set(season,(this.points.get(season)??0)+policy.killPoints)
      this.gold+=curve(b.goldKill,level)
      s.rep+=Math.round(b.repKill*f.a.rep)
      for(let i=0;i<event.drops;i++)this.loot(h,level)
      if(s.level<z.max){
        const gained=Math.round(curve(b.xpKill,level)*f.a.xp*event.xp*(time<this.perks.boost?1+policy.boost:1))
        s.xp+=gained
        this.gainedXP+=gained
        while(s.level<z.max && s.xp>=curve(b.xpRequired,s.level)){
          s.xp-=curve(b.xpRequired,s.level++)
          f=this.fighter(h)
          if(s.level===b.levelCap) s.xp=0
        }
      }
      heal(f,f.a.hp*b.regen)
    }
  }
  settle(){
    const row=this.db.prepare<[number],{last_ms:number,expires_ms:number|null}>(
      'SELECT last_ms,expires_ms FROM users LEFT JOIN vip ON users.id=vip.user WHERE users.id=?').get(this.user)
    check(row,'Conta inexistente')
    const elapsed=Math.floor((this.now-row.last_ms)/1000)
    const cap=(row.expires_ms && row.expires_ms>this.now?b.offlineHours.vip:b.offlineHours.free)*3600
    const seconds=Math.max(0,Math.min(cap,elapsed))
    if(seconds){
      const changes=this.heroes.map(h=>{
        const {level,xp,kills}=h.state
        const before={...this.job(h)},previousXP=this.gainedXP
        this.advance(h,seconds,row.last_ms+(elapsed-seconds)*1000)
        const job=this.job(h)
        return {gainedXP:this.gainedXP-previousXP,id:h.id,name:h.name,level,finalLevel:h.state.level,xp,finalXp:h.state.xp,
          kills:h.state.kills-kills,ore:job.ore-before.ore,herbs:job.herbs-before.herbs,
          dust:job.dust-before.dust,scrolls:job.scrolls-before.scrolls}
      })
      this.db.prepare('UPDATE users SET last_ms=? WHERE id=?').run(row.last_ms+elapsed*1000,this.user)
      for(const [season,points] of this.points){
        const pass=getPass(this.db,this.user,season)
        pass.xp+=points
        savePass(this.db,this.user,pass)
      }
      if(this.gold||this.drops) this.log('rewards',{seconds,gold:this.gold,drops:this.drops,points:[...this.points]})
      const active=missions(this.perks,this.now)
      this.perks.missions=Object.fromEntries(active.map(m=>[m.key,m.count]))
      store(this.db,this.user,this.perks)
      this.points.clear()
      const result={elapsed,hits:this.hits,loot:[...this.lootCounts],seconds,gold:this.gold,drops:this.drops,changes,cap}
      this.save()
      return result
    }
    return {seconds,gold:this.gold,drops:this.drops}
  }
  save(){
    for(const h of this.heroes){
      this.db.prepare('UPDATE heroes SET state=? WHERE id=?').run(JSON.stringify(h.state),h.id)
    }
    for(const j of this.jobs){
      this.db.prepare('UPDATE professions SET job=@job,elapsed=@elapsed,ore=@ore,herbs=@herbs,dust=@dust,scrolls=@scrolls WHERE hero=@hero').run(j)
    }
    if(this.gold){
      check(this.db.prepare('UPDATE wallets SET gold=gold+?,version=version+1 WHERE user=? AND version=?')
        .run(this.gold,this.user,this.wallet.version).changes,'Saldo desatualizado')
      this.wallet.gold+=this.gold
      this.wallet.version++
      this.gold=0
    }
  }
}
