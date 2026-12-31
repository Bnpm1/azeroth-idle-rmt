import {randomInt} from 'node:crypto'
import {z} from 'zod'
import {raidDamage,weekUTC,fortress,fortressGoal,prestigeCost,rollMount,rules as r,strike} from '../../shared/legacy'
import {b,c,stats} from '../combat'
import {audit,check,day,move} from '../ledger'
import {roster,type World} from '../world'

const uint=z.number().int().min(0).safe()
export const legacyCommand=z.object({
  type:z.literal('legacy'),key:z.string().uuid(),price:uint,
  order:z.discriminatedUnion('kind',[
    z.object({kind:z.literal('bond'),id:uint,version:uint}),
    z.object({kind:z.literal('prestige'),rank:uint}),
    z.object({kind:z.literal('expand'),rank:uint}),
    z.object({kind:z.literal('buyMount'),id:uint}),
    z.object({kind:z.literal('equip'),id:z.number().int().min(-1).max(c.mounts.length-1)}),
    z.object({kind:z.literal('roll')}),
    z.object({kind:z.enum(['astralMount','armor','renown','toggleAstral','toggleArmor','trail']),id:uint,revision:uint}),
    z.object({kind:z.literal('forge'),revision:uint,recycle:z.boolean().optional()}),
    z.object({kind:z.literal('expedition'),id:uint,week:uint,revision:uint}),
    z.object({kind:z.literal('create'),name:z.string().trim().min(3).max(24).regex(/^[\p{L}\d -]+$/u)}),
    z.object({kind:z.literal('join'),id:uint}),
    z.object({kind:z.literal('leave'),id:uint}),
    z.object({kind:z.literal('donate'),id:uint,amount:uint.min(1)}),
    z.object({kind:z.literal('fight'),mode:z.union([z.literal(0),z.literal(1)]),day:uint,entry:uint})
  ])
}).strict()

type Guild={id:number,name:string,gold:number,leader:number,version:number}
function membership({db,user}:World){
  return db.prepare<[number],Guild>('SELECT g.* FROM guilds g JOIN guild_members m ON g.id=m.guild WHERE m.user=?').get(user)
}
export function legacyView(w:World){
  const {db,user,now,state}=w
  const today=Math.floor(now/day),l=state.legacy
  const guild=membership(w)
  const members=guild?db.prepare<[number],{user:number,donated:number}>(
    'SELECT user,donated FROM guild_members WHERE guild=? ORDER BY donated DESC,user').all(guild.id):[]
  const directory=guild?[]:db.prepare<[],Guild & {size:number}>(`SELECT g.*,count(*) size FROM guilds g
    JOIN guild_members m ON g.id=m.guild GROUP BY g.id HAVING count(*)<${r.guildSize} ORDER BY g.id`).all()
  const targets=r.targets.map(({hp},mode)=>{
    const scope=mode?guild?.id:0
    if(scope===undefined)return null
    const total=Number(db.prepare('SELECT damage FROM encounters WHERE day=? AND scope=?').pluck().get(today,scope)??0)
    const hits=db.prepare<[number,number],{user:number,damage:number}>(`SELECT user,damage FROM expeditions
      WHERE day=? AND scope=? ORDER BY damage DESC,user LIMIT 5`).all(today,scope)
    const mine=Number(db.prepare('SELECT damage FROM expeditions WHERE day=? AND scope=? AND user=?').pluck().get(today,scope,user)??0)
    return {remaining:hp-total%hp,kills:Math.floor(total/hp),hits,mine,entries:l.day===today?l.entries[mode]:0}
  })
  const week=weekUTC(today)
  const weekly=guild?db.prepare<[number,number],{user:number,damage:number}>(
    'SELECT user,damage FROM weekly_hunts WHERE guild=? AND week=? ORDER BY damage DESC,user').all(guild.id,week):[]
  const participated=!!db.prepare('SELECT 1 FROM weekly_hunts WHERE week=? AND user=?').get(week,user)
  return {user,today,week,weekly,participated,guild:guild??null,members,directory,targets}
}

// Called only inside the same immediate transaction as World.save and audit.
export function performLegacy(w:World,x:z.infer<typeof legacyCommand>){
  const {db,user,state,now}=w,l=state.legacy,o=x.order
  const payload=JSON.stringify(x)
  const prior=db.prepare('SELECT payload FROM requests WHERE user=? AND key=?').pluck().get(user,x.key)
  if(prior!==undefined){check(prior===payload,'Chave de operação reutilizada');return false}
  const today=Math.floor(now/day)
  let price:number|undefined=0,id=-1,damage=0,drop=0
  const shop=l.workshop
  let spentFragments=0,coins=0
  if('revision' in o){
    check(o.revision===shop.revision,'Oficina desatualizada')
    shop.revision++
    if(o.kind!=='toggleAstral'&&o.kind!=='toggleArmor'&&o.kind!=='trail'){
      const cost=o.kind==='forge'&&o.recycle?r.recycle:r.workshop[o.kind]
      check(l.fragments>=cost.fragments,'Fragmentos insuficientes')
      price=cost.gold
      spentFragments=cost.fragments
      l.fragments-=spentFragments
    }
  }
  switch(o.kind){
    case 'astralMount':case 'armor':case 'renown':case 'toggleArmor':case 'toggleAstral':{
      check(l.mounts.includes(o.id),'Montaria não adquirida')
      id=o.id
      const style=shop.styles[id]??={astralMount:false,armor:false,renown:0,hideAstral:false,hideArmor:false}
      if(o.kind==='renown')style.renown++
      else if(o.kind==='toggleArmor'||o.kind==='toggleAstral'){
        const armor=o.kind==='toggleArmor'
        check(armor?style.armor:style.astralMount,'Aparência bloqueada')
        if(armor)style.hideArmor=!style.hideArmor
        else style.hideAstral=!style.hideAstral
      }else{
        check(!style[o.kind],'Aparência já adquirida')
        style[o.kind]=true
      }
      break
    }
    case 'forge':
      coins=r.forgeCoins
      break
    case 'trail':
      id=o.id
      check(c.mountTrails[id],'Rastro inválido')
      if(!shop.trails.includes(id)){
        check(shop.coins>=r.trailCost,'Moedas insuficientes')
        coins=-r.trailCost
        shop.trails.push(id)
      }
      shop.trail=shop.trail===id?-1:id
      break
    case 'expedition':{
      const g=membership(w)
      check(g&&o.id===g.id,'Guilda alterada')
      check(state.level===b.levelCap&&!state.rest,'Exige nível máximo e equipe recuperada')
      check(o.week===weekUTC(today),'Nova semana UTC')
      id=g.id
      const team=roster(db,user,true).map(h=>({hp:h.hp,stats:stats(h.data,state.level,h.bond)}))
      damage=raidDamage(team,fortress(g.gold).level)
      check(damage>0,'Equipe indisponível')
      check(db.prepare('INSERT OR IGNORE INTO weekly_hunts(week,user,guild,damage) VALUES(?,?,?,?)')
        .run(o.week,user,id,damage).changes,'Expedição semanal já realizada')
      coins=r.expeditionCoins
      break
    }
    case 'bond':{
      const hero=roster(db,user,true).find(h=>h.id===o.id)
      check(hero&&hero.version===o.version,'Selecione um herói ativo')
      const rank=hero.bond??0
      price=r.bondCosts[rank]
      check(price!==undefined&&(hero.battles??0)>=(rank+1)*r.bondKills,'Vínculo máximo ou abates insuficientes')
      check(db.prepare('UPDATE heroes SET bond=bond+1,version=version+1 WHERE id=? AND user=? AND version=? AND position IS NOT NULL')
        .run(o.id,user,o.version).changes)
      id=o.id
      break
    }
    case 'prestige':
      check(state.level===b.levelCap&&o.rank===l.prestige&&l.xp>=r.prestigeXP,'Prestígio indisponível')
      price=prestigeCost(l.prestige)
      l.xp-=r.prestigeXP
      id=++l.prestige
      break
    case 'expand':
      check(o.rank===l.boxes,'Capacidade alterada')
      price=r.boxCosts[l.boxes]
      id=++l.boxes
      break
    case 'buyMount':
      check(!l.mounts.includes(o.id)&&c.mounts[o.id],'Montaria indisponível')
      price=r.mountPrices[o.id]
      id=o.id
      l.mounts.push(id)
      break
    case 'roll':
      check(l.fragments>=r.fragments&&l.mounts.length<c.mounts.length,'Fragmentos insuficientes ou coleção completa')
      id=rollMount(l.mounts,randomInt)
      l.fragments-=r.fragments
      l.mounts.push(id)
      break
    case 'equip':
      check(o.id===-1||l.mounts.includes(o.id),'Montaria não adquirida')
      id=l.equipped=o.id
      break
    case 'create':case 'join':{
      check(!membership(w),'Você já pertence a uma guilda')
      if(o.kind==='create'){
        price=r.guildCost
        const result=db.prepare('INSERT OR IGNORE INTO guilds(name,leader) VALUES(?,?)').run(o.name,user)
        check(result.changes,'Nome já utilizado')
        id=Number(result.lastInsertRowid)
      }else{
        id=o.id
        check(db.prepare('SELECT 1 FROM guilds WHERE id=? AND (SELECT count(*) FROM guild_members WHERE guild=?)<?')
          .get(id,id,r.guildSize),'Guilda indisponível')
      }
      db.prepare('INSERT INTO guild_members(user,guild) VALUES(?,?)').run(user,id)
      break
    }
    case 'leave':case 'donate':{
      const g=membership(w)
      check(g&&o.id===g.id,'Guilda alterada')
      id=g.id
      if(o.kind==='donate'){
        check(g.gold+o.amount<=fortressGoal,'Contribuição acima do limite da fortaleza')
        price=o.amount
        check(db.prepare('UPDATE guilds SET gold=gold+?,version=version+1 WHERE id=? AND version=?').run(price,id,g.version).changes)
        check(db.prepare('UPDATE guild_members SET donated=donated+? WHERE user=?').run(price,user).changes)
      }else{
        check(db.prepare('DELETE FROM guild_members WHERE user=?').run(user).changes)
        if(user===g.leader){
          const next=db.prepare('SELECT user FROM guild_members WHERE guild=? ORDER BY donated DESC,user LIMIT 1').pluck().get(id)
          if(next)check(db.prepare('UPDATE guilds SET leader=?,version=version+1 WHERE id=? AND version=?').run(next,id,g.version).changes)
          else check(db.prepare('DELETE FROM guilds WHERE id=? AND version=?').run(id,g.version).changes)
        }
      }
      break
    }
    case 'fight':{
      check(state.level===b.levelCap&&!state.rest,'Exige nível máximo e equipe recuperada')
      check(o.day===today,'Novo dia UTC. Confira as entradas.')
      if(l.day!==today){l.day=today;l.entries=[0,0]}
      const mode=o.mode,entry=l.entries[mode]
      check(o.entry===entry&&entry<r.entry.length,'Entrada esgotada ou desatualizada')
      const g=membership(w)
      check(!mode||g,'A raide exige uma guilda')
      id=mode?g!.id:0
      price=r.entry[entry]
      const team=roster(db,user,true).map(h=>({hp:h.hp,stats:stats(h.data,state.level,h.bond)}))
      const hit=strike(team,mode,fortress(g?.gold??0).level,randomInt)
      damage=hit.damage;drop=hit.drop
      check(damage>0,'Equipe indisponível')
      db.prepare('INSERT OR IGNORE INTO encounters(day,scope,damage,version) VALUES(?,?,0,0)').run(today,id)
      const version=db.prepare('SELECT version FROM encounters WHERE day=? AND scope=?').pluck().get(today,id)
      check(db.prepare('UPDATE encounters SET damage=damage+?,version=version+1 WHERE day=? AND scope=? AND version=?')
        .run(damage,today,id,version).changes)
      db.prepare(`INSERT INTO expeditions VALUES(?,?,?,?)
        ON CONFLICT(day,scope,user) DO UPDATE SET damage=damage+excluded.damage`).run(today,id,user,damage)
      l.entries[mode]++
      l.fragments+=drop
      break
    }
  }
  check(price!==undefined&&price===x.price,'Valor alterado ou limite alcançado')
  if(price)move(db,user,{gold:-price},o.kind==='fight'?o.mode?'raid':'world_boss':'legacy_'+o.kind,x.key)
  shop.coins+=coins
  l.receipt={key:x.key,action:o.kind,id,damage,drop,paid:price,spentFragments,coins}
  db.prepare('INSERT INTO requests VALUES(?,?,?,?)').run(user,x.key,payload,JSON.stringify(l.receipt))
  audit(db,user,'legacy_result',l.receipt)
  return true
}
