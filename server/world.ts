import type {DB} from './db'
import {attributes,b,c,curve,gear,heal,pick,receive,strike,type Hero,type Item} from './combat'

import {check,getPass,savePass,policy,seasonAt,type Wallet} from './ledger'
export {check,RuleError} from './ledger'
type Job={hero:number,job:number,elapsed:number,ore:number,herbs:number,dust:number,scrolls:number}
type StoredHero=Omit<Hero,'state'>&{state:string}
type StoredItem=Omit<Item,'data'>&{data:string}

export class World {
  heroes:Hero[]
  equipped:Item[]
  wallet:Wallet
  jobs:Job[]
  private points=new Map<number,number>()
  drops=0
  gold=0
  constructor(readonly db:DB,readonly user:number,readonly now:number){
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
  fighter(h:Hero){
    return {s:h.state,a:attributes(h,this.equipped.filter(i=>i.equipped===h.id))}
  }
  job(h:Hero){return this.jobs.find(j=>j.hero===h.id)!}
  log(action:string,details:unknown){
    this.db.prepare('INSERT INTO transaction_logs(user,at_ms,action,details) VALUES(?,?,?,?)')
      .run(this.user,this.now,action,JSON.stringify(details))
  }
  add(item:ReturnType<typeof gear>,bound=false){
    this.drops++
    return Number(this.db.prepare('INSERT INTO inventory(user,data,slot,binding,bound) VALUES(?,?,?,?,?)')
      .run(this.user,JSON.stringify(item.data),item.slot,bound?'BoP':'BoE',Number(bound)).lastInsertRowid)
  }
  loot(s:Hero['state'],level:number){
    if(++s.pity>=b.pity || Math.random()<b.legendRate){
      s.pity=0
      this.add(gear(level,5,0,Math.floor(Math.random()*c.legends.length)))
    } else if(Math.random()<b.mountRate){
      this.add({slot:-1,data:{name:pick(c.mounts),rarity:3,tier:0,legend:-1,stats:[]}})
    } else if(Math.random()<b.dropRate){
      let roll=Math.random()*b.rarityWeights.reduce((v,w)=>v+w,0)
      const rarity=b.rarityWeights.findIndex(w=>(roll-=w)<0)
      if(rarity<=0) this.gold+=b.scrapGold
      else this.add(gear(level,rarity,rarity===4?Math.ceil(level*c.sets.length/b.levelCap):0))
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
      const level=Math.min(z.max,s.level)
      const hp=curve(b.mobHp,level)
      if(!s.enemy){
        s.enemy=hp
        s.mob=pick(z.mobs)
      }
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
      const season=seasonAt(start+(t+1)*1000)
      this.points.set(season,(this.points.get(season)??0)+policy.killPoints)
      this.gold+=curve(b.goldKill,level)
      s.rep+=Math.round(b.repKill*f.a.rep)
      this.loot(s,level)
      if(s.level<z.max){
        s.xp+=Math.round(curve(b.xpKill,level)*f.a.xp)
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
        const before={...this.job(h)}
        this.advance(h,seconds,row.last_ms+(elapsed-seconds)*1000)
        const job=this.job(h)
        return {id:h.id,name:h.name,level,finalLevel:h.state.level,xp,finalXp:h.state.xp,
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
      this.points.clear()
      const result={seconds,gold:this.gold,drops:this.drops,changes,cap}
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
