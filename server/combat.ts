import catalog from '../shared/data/azeroth-catalog.json'
import balance from '../shared/data/balance-config.json'
export {catalog as c, balance as b}
const c = catalog, b = balance
export const pick = <T>(list:T[]) => list[Math.floor(Math.random()*list.length)]
export const curve = (pair:number[], level:number) => pair[0]+pair[1]*level

export function initial(zone:number){
  return {resource:null as number|null,zoneKills:{} as Record<number,number>,training:0,enchanted:false,repairBill:0,xpDay:-1,dailyKills:0,instanceWins:0,legendKills:0,durability:b.economy.durability,delay:0,zone,level:1,xp:0,rep:0,hp:curve(b.hp,1),shield:0,enemy:0,mob:'',kills:0,
    pity:0,talents:[0,0,0],rotation:0,charge:0,buff:0,rest:0,skill:'',proc:''}
}
export type State = ReturnType<typeof initial>
export type Hero = {id:number,user:number,name:string,race:number,class:number,spec:number,state:State}
export type Gear = {name:string,rarity:number,stats:number[],tier:number,legend:number}
export type Item = {id:number,user:number,slot:number,data:Gear,plus:number,version:number,
  binding:'BoE'|'BoP',bound:number,equipped:number|null}

export function gear(level:number, rarity:number, tier=0, legend=-1){
  const slot = legend>=0 ? c.slots.length-1 : Math.floor(Math.random()*c.slots.length)
  const stats = c.stats.map(()=>0)
  const power = Math.ceil(level*b.statPerLevel*b.quality[rarity])
  stats[pick([0,1,2])] = power
  stats[pick([3,4,5,6])] = Math.ceil(power*b.secondary)
  let name = c.slots[slot]
  if(rarity===2){
    const suffix=pick(c.suffixes)
    name+=' '+suffix.name
    for(const i of suffix.stats) stats[i]+=Math.ceil(power*b.suffix)
  }
  if(tier) name+=' T'+tier+' '+c.sets[tier-1].name
  if(legend>=0) name=c.legends[legend].name
  return {slot,data:{name,rarity,stats,tier,legend}}
}

export function attributes(h:Hero,items:Item[]){
  const s=h.state, spec=c.classes[h.class].specs[h.spec]
  const passive=(key:keyof typeof b.racial)=>c.races[h.race].passives.includes(key)?b.racial[key]:0
  const stats=c.stats.map(()=>0)
  const counts=new Map<number,number>()
  let proc=''
  for(const item of items){
    const {tier,legend}=item.data
    if(tier) counts.set(tier,(counts.get(tier)??0)+1)
    if(legend>=0) proc=c.legends[legend].proc
    item.data.stats.forEach((v,i)=>stats[i]+=v*(1+b.upgradePower*item.plus))
  }
  let bonus=0
  for(const [tier,n] of counts) c.sets[tier-1].pieces.forEach((p,i)=>{
    if(n>=p) bonus+=b.setPower[i]
  })
  const [str,agi,int,sta,crit,haste,armor]=stats
  const hp=Math.round((curve(b.hp,s.level)+sta*b.staminaHp)*(1+s.talents[1]*b.talentHealth+passive('health')))
  const power=(1+(s.training??0)*b.economy.trainingBonus)*(s.durability===0?b.economy.brokenPower:1)*(curve(b.attack,s.level)+(spec.magic?int:str+agi))*
    (1+bonus+s.talents[0]*b.talentPower+(spec.magic?0:passive('physical')))
  const resourceType=c.resources[h.class] as keyof typeof b.resourceCycle
  return {resourceType,spec,hp,power,stats,gearScore:Math.round(stats.reduce((x,y)=>x+y,0)),proc,
    crit:b.crit+crit*b.rating+s.talents[2]*b.talentCrit+(spec.magic?passive('spellCrit'):0),
    haste:Math.min(b.hasteCap,haste*b.rating),dodge:passive('dodge'),leech:passive('leech'),
    healing:1+passive('healing'),mining:1+passive('mining'),xp:1+passive('xp'),rep:1+passive('reputation'),
    taken:(spec.role==='tank'?b.tankDamageTaken:1)/(1+armor*(1+passive('armor'))/b.armorScale)}
}
export type Hit={skill:string,damage:number,critical:boolean,healing:number,proc:string}
export type Fighter={report?:(hit:Hit)=>void,s:State,a:ReturnType<typeof attributes>}
export function heal(f:Fighter,value:number){
  f.s.hp=Math.min(f.a.hp,f.s.hp+value*f.a.healing)
}
export function resource({a,s}:Fighter){
  if(s.resource!=null)return s.resource
  // Recover the current cycle for heroes saved before resource bars existed.
  const cycle=b.resourceCycle[a.resourceType]
  const start=cycle[0]>0?0:b.resourceMax
  return cycle.slice(0,s.rotation).reduce((n,delta)=>n+delta,start)
}
function hit(f:Fighter,target:Fighter,fraction:number,solo=true){
  const {s,a}=f
  const i=s.rotation
  const delta=b.resourceCycle[a.resourceType][i]
  s.resource=Math.max(0,Math.min(b.resourceMax,resource(f)+delta))
  s.skill=a.spec.rotation[i]
  s.rotation=(i+1)%a.spec.rotation.length
  const before=target.s.hp,critical=Math.random()<a.crit
  let damage=a.power*b.skills[i]*(s.buff?1+b.buffPower:1)*(critical?b.critMultiplier:1)
  if(a.spec.role==='healer'){
    heal(target,damage*b.heal*a.healing)
    damage*=solo?b.soloHealerDamage:b.healerDamage
  }
  const triggered=a.proc && Math.random()<b.procRate
  if(triggered){
    s.proc=a.proc
    switch(a.proc){
      case 'damage': damage+=a.power*b.procDamage; break
      case 'shield': s.shield=a.hp*b.procShield; break
      case 'combo': damage*=1+b.procCombo; break
      case 'heal': heal(target,a.power*b.procHealing); break
      case 'execute': if(fraction<=b.executeThreshold) damage*=b.procExecute
    }
  }
  heal(f,damage*a.leech)
  f.report?.({skill:s.skill,damage,critical,healing:target.s.hp-before,proc:triggered?a.proc:''})
  return damage
}
export function strike(f:Fighter,target:Fighter,fraction:number,solo=true){
  f.s.charge+=1+f.a.haste
  f.s.proc=''
  let total=0
  while(f.s.charge>=1){
    total+=hit(f,target,fraction,solo)
    f.s.charge--
  }
  return total
}
export function receive({s,a}:Fighter,damage:number){
  if(Math.random()<a.dodge) return
  const incoming=damage*a.taken
  s.hp=Math.max(0,s.hp-Math.max(0,incoming-s.shield))
  s.shield=Math.max(0,s.shield-incoming)
}

export function encounter(team:Fighter[],level:number,raid:boolean){
  const average=team.reduce((n,f)=>n+f.a.gearScore,0)/team.length
  const penalty=average<recommended(level)&&(!raid||c.instances.some(d=>d.level===level&&d.type==='raid')||team.every(f=>f.s.level<=level))?b.progression.bossPenalty:1
  const max=curve(b.mobHp,level)*(raid?b.instanceHp:b.bossHp)*penalty
  const damage=curve(b.mobAttack,level)*(raid?b.instanceAttack:b.bossAttack)
  const limit=raid?b.instanceEnrage:b.zoneEnrage
  const timeline=[max]
  let hp=max
  for(let second=1;second<=limit;second++){
    const alive=team.filter(f=>f.s.hp>0)
    const target=alive.find(f=>f.a.spec.role==='tank')??alive[0]
    if(!target) return {timeline,win:false,reason:'defeat',second}
    for(const f of alive){
      hp-=strike(f,target,hp/max,!raid)
      if(hp<=0)break
    }
    timeline.push(Math.max(0,hp))
    if(hp<=0)return {timeline,win:true,reason:'victory',second}
    receive(target,damage)
  }
  return {timeline,win:false,reason:'enrage',second:limit}
}

export const recommended=(level:number)=>Math.ceil(level*b.progression.gearPerLevel)
export const mobHealth=(level:number)=>Math.round(curve(b.mobHp,level)*(1+level*b.mobGrowth))
