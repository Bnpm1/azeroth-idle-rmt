import {z} from 'zod'
import {b,c,curve,encounter,gear,resource,initial,pick,type Hero} from './combat'
import {World,check} from './world'
import type {DB} from './db'

const index=z.number().int().nonnegative().safe()
const hero=z.object({hero:index})
const item=hero.extend({item:index,version:index})
const commands=z.discriminatedUnion('type',[
  z.object({type:z.literal('state'),after:index.default(0)}),
  z.object({type:z.literal('tick')}),
  z.object({type:z.literal('create'),name:z.string().trim().min(2).max(24),race:index,class:index,spec:index}),
  hero.extend({type:z.literal('map'),zone:index}),
  hero.extend({type:z.literal('boss')}),
  hero.extend({type:z.literal('talent'),node:index}),
  hero.extend({type:z.literal('profession'),job:index}),
  item.extend({type:z.literal('equip')}),
  item.extend({type:z.literal('unequip')}),
  item.extend({type:z.literal('disenchant')}),
  item.extend({type:z.literal('enchant'),protect:z.boolean().default(false)}),
  z.object({type:z.literal('instance'),loop:z.boolean().optional(),instance:index,team:z.array(index).min(1).max(5)})
])
type Command=z.infer<typeof commands>
type Role=keyof typeof b.party

function find(w:World,id:number){
  const h=w.heroes.find(h=>h.id===id)
  check(h,'Herói indisponível')
  return h
}
function create(w:World,x:Extract<Command,{type:'create'}>){
  const race=c.races[x.race]
  check(race && c.classes[x.class]?.specs[x.spec])
  check(w.heroes.length<b.economy.warband && !w.heroes.some(h=>h.name===x.name),'Warband cheia ou nome em uso')
  const zone=c.factions[race.faction].start
  const id=Number(w.db.prepare('INSERT INTO heroes(user,name,race,class,spec,state) VALUES(?,?,?,?,?,?)')
    .run(w.user,x.name,x.race,x.class,x.spec,JSON.stringify(initial(zone))).lastInsertRowid)
  w.db.prepare('INSERT INTO professions(hero) VALUES(?)').run(id)
  w.db.prepare('INSERT INTO zones(hero,zone) VALUES(?,?)').run(id,zone)
  return {id}
}
function instance(w:World,x:Extract<Command,{type:'instance'}>){
  const d=c.instances[x.instance]
  check(d && new Set(x.team).size===x.team.length)
  const team=x.team.map(id=>{
    const h=find(w,id)
    check(h.state.level>=d.level && !h.state.rest)
    return w.fighter(h)
  })
  for(const role of Object.keys(b.party) as Role[]){
    check(team.filter(f=>f.a.spec.role===role).length<=b.party[role],'Composição inválida')
  }
  const day=Math.floor(w.now/86400000)
  const keys=[w.user,x.instance]
  const last=w.db.prepare<number[],{day:number,attempts:number,wins:number}>(
    'SELECT day,attempts,wins FROM dungeons WHERE user=? AND instance=?').get(...keys)
  const attempts=last?.day===day?last.attempts:0
  check(attempts<(w.vip?b.vipDailyKeys:b.dailyKeys),'Chaves esgotadas')
  const result=encounter(team,d.level,true)
  w.db.prepare('INSERT OR REPLACE INTO dungeons VALUES(?,?,?,?,?)')
    .run(...keys,day,attempts+1,(last?.wins??0)+Number(result.win))
  const reward=result.win?w.add(d.legend>=0 && Math.random()<b.legendRate?
    gear(d.level,5,0,d.legend):gear(d.level,4,pick(d.tiers)),true):null
  return {...result,reward}
}

function modify(w:World,h:Hero,x:Extract<Command,{item:number}>){
  const i=w.items('AND id=? AND NOT EXISTS (SELECT 1 FROM auctions WHERE item=inventory.id)',[x.item])[0]
  check(i && i.version===x.version,'Item indisponível ou versão antiga')
  check(!i.equipped || i.equipped===h.id)
  check(i.slot>=0 || (i.slot===-1&&(x.type==='equip'||x.type==='unequip')))
  const j=w.job(h)
  let success=true,cost=0
  switch(x.type){
    case 'equip':
      check(!i.equipped && !w.equipped.some(e=>e.equipped===h.id && e.slot===i.slot))
      i.bound=1
      i.equipped=h.id
      break
    case 'unequip':
      check(i.equipped===h.id)
      i.equipped=null
      break
    case 'disenchant':
      check(j.job===4 && !i.equipped)
      check(w.db.prepare('DELETE FROM inventory WHERE user=? AND id=? AND version=?').run(w.user,i.id,i.version).changes)
      j.dust+=b.dustYield*i.data.rarity
      return {dust:j.dust}
    case 'enchant':
      cost=b.upgradeGold[i.plus]
      check(j.job===4 && cost && w.wallet.gold>=cost && j.dust>=b.upgradeDust,'Recursos insuficientes ou limite atingido')
      if(x.protect){
        check(j.scrolls>0,'Sem pergaminho')
        j.scrolls--
      }
      j.dust-=b.upgradeDust
      w.gold-=cost
      success=Math.random()<b.upgradeChance[i.plus]
      if(success) i.plus++
      else if(!x.protect) i.plus=Math.max(0,i.plus-b.failureLoss)
  }
  check(w.db.prepare('UPDATE inventory SET bound=?,equipped=?,plus=?,version=version+1 WHERE id=? AND user=? AND version=?')
    .run(i.bound,i.equipped,i.plus,i.id,w.user,i.version).changes)
  w.equipped=w.items('AND equipped IS NOT NULL')
  h.state.hp=Math.min(h.state.hp,w.fighter(h).a.hp)
  return {success,cost,plus:i.plus,version:i.version+1}
}

function action(w:World,x:Command){
  if(x.type==='tick'||x.type==='state') return null
  if(x.type==='create') return create(w,x)
  if(x.type==='instance'){
    check(!x.loop||w.vip)
    let result=instance(w,x),runs=1
    while(x.loop&&result.win&&runs<b.vipDailyKeys){
      const attempts=w.db.prepare('SELECT attempts FROM dungeons WHERE user=? AND instance=?').pluck().get(w.user,x.instance)
      if(attempts===b.vipDailyKeys)break
      result=instance(w,x);runs++
    }
    return {...result,runs}
  }
  const h=find(w,x.hero),s=h.state
  if('item' in x) return modify(w,h,x)
  switch(x.type){
    case 'talent': {
      const used=s.talents.reduce((v,n)=>v+n,0)
      check(used<=s.level-b.talentStart && used>=b.talentRequires[x.node] && s.talents[x.node]<b.talentCaps[x.node])
      s.talents[x.node]++
      break
    }
    case 'profession':
      check(c.professions[x.job])
      w.job(h).job=x.job
      w.job(h).elapsed=0
      break
    case 'map':
      check(w.db.prepare('SELECT 1 FROM zones WHERE hero=? AND zone=?').get(h.id,x.zone),'Zona bloqueada')
      s.zone=x.zone
      s.enemy=0
      s.mob=''
      break
    case 'boss': {
      const z=c.zones[s.zone]
      check(s.level>=z.max && !s.rest)
      const result=encounter([w.fighter(h)],z.max,false)
      if(result.win){
        w.db.prepare('UPDATE zones SET cleared=1 WHERE hero=? AND zone=?').run(h.id,s.zone)
        for(const next of z.next) w.db.prepare('INSERT OR IGNORE INTO zones(hero,zone) VALUES(?,?)').run(h.id,next)
      }
      return result
    }
  }
  return {success:true}
}

export function play(db:DB,user:number,input:unknown){
  const x=commands.parse(input)
  const now=Date.now()
  // Commit elapsed time independently of any command rejection.
  const progress=db.transaction(()=>new World(db,user,now).settle()).immediate()
  return db.transaction(()=>{
    const w=new World(db,user,now)
    const result=action(w,x)
    if(x.type!=='tick' && x.type!=='state'){
      for(const h of w.heroes) if(!h.state.hp) h.state.rest=b.respawn
      w.save()
      w.log(x.type,{command:x,result})
    }
    const current=x.type==='create'?new World(db,user,now):w
    const heroes=current.heroes.map(h=>{
      const level=h.state.level
      const fighter=current.fighter(h)
      return {...h,...fighter.a,resource:resource(fighter),profession:current.job(h),
        nextXp:curve(b.xpRequired,level),enemyMax:curve(b.mobHp,Math.min(level,c.zones[h.state.zone].max))}
    })
    const state=x.type==='state'?{
      inventory:w.items('AND id>? AND NOT EXISTS (SELECT 1 FROM auctions WHERE item=inventory.id) ORDER BY id LIMIT 100',[x.after]),
      zones:db.prepare<[number],{hero:number,zone:number,cleared:number}>('SELECT zones.* FROM zones JOIN heroes ON heroes.id=zones.hero WHERE user=?').all(user),
      dungeons:db.prepare<[number],{instance:number,day:number,attempts:number,wins:number}>('SELECT * FROM dungeons WHERE user=?').all(user)
    }:{}
    const vip=!!db.prepare('SELECT 1 FROM vip WHERE user=? AND expires_ms>?').get(user,now)
    const revision=db.prepare<[number,number],{command:number,lastItem:number}>(`
      SELECT coalesce((SELECT max(id) FROM transaction_logs WHERE user=? AND action<>'rewards'),0) AS command,
             coalesce((SELECT max(id) FROM inventory WHERE user=? AND NOT EXISTS (SELECT 1 FROM auctions WHERE item=inventory.id)),0) AS lastItem`).get(user,user)!
    const admin=!!db.prepare("SELECT 1 FROM users WHERE id=? AND role='ADMIN'").get(user)
    return {admin,events:w.events,capacity:b.economy.warband,progress,result,heroes,revision,wallet:w.wallet,equipped:current.equipped,day:Math.floor(now/86400000),vip,...state}
  }).immediate()
}
