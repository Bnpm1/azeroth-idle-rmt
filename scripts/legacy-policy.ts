import {rules as r,fortress,fortressGoal,rollMount,strike,prestigeCost} from '../shared/legacy'
import {b,killGold,type Fighter} from '../server/combat'
import {stream} from './population'
import type {Day} from './phase7'

export const legacySeed=(seed:number)=>seed^0x673ad9
export function legacyFlows(){
  return {astralMount:0,armor:0,expedition:0,renown:0,forge:0,usedFragments:0,stable:0,slots:0,rank:0,leader:0,maxBonds:0,guildLevel:0,bondTen:0,bondUp:0,bond:0,prestige:0,expansion:0,guild:0,boss:0,raid:0,mount:0,fragments:0,rolls:0,bossRuns:0,raidRuns:0,bossDamage:0,raidDamage:0}
}
export function spending(d:Pick<ReturnType<typeof legacyFlows>,keyof typeof r.workshop | "bond"|"prestige"|"expansion"|"guild"|"boss"|"raid"|"mount">){
  return d.bond+d.prestige+d.expansion+d.guild+d.boss+d.raid+d.mount+(d.astralMount??0)+(d.armor??0)+(d.expedition??0)+(d.renown??0)+(d.forge??0)
}

// A cohort is a potential guild. Contributions are burned, never transferred.
export function legacyPolicy(seed:number,id:number,guild:{created:boolean,gold:number}){
  const draw=stream(legacySeed(seed)),owned:number[]=[]
  let variants=0,armors=0
  let spent=0,fragments=0,prestige=0,boxes=0,peak=0
  return {
    capacity:()=>b.economy.bag+boxes*r.boxSlots,
    visit(day:number,player:{gold:number},team:Fighter[],earned:number,d:Day){
      // Conservative spending preference, not an unlock condition in the game.
      peak=Math.max(peak,player.gold+spent)
      const budget=Math.min(player.gold-3000000,Math.floor(peak*0.35)-spent)
      const buy=(key:keyof typeof r.workshop|'bond'|'prestige'|'expansion'|'guild'|'boss'|'raid'|'mount',cost:number|undefined)=>{
        if(cost===undefined||cost>0&&(earned<r.simulation.startGold||cost>budget-spending(d)))return false
        d[key]+=cost;player.gold-=cost
        return true
      }
      if(!guild.created&&id%10===9&&buy('guild',r.guildCost))guild.created=true
      const phase=(day+id)%7
      if(phase===0&&guild.created&&guild.gold+50000<=fortressGoal&&buy('guild',50000))guild.gold+=50000
      if(phase===1&&Math.floor(earned/killGold(b.levelCap))>=(prestige+1)*r.prestigeXP&&buy('prestige',prestigeCost(prestige)))prestige++
      if(phase===2&&boxes<3&&buy('expansion',r.boxCosts[boxes]))boxes++
      if(phase===3){
        const hero=team[0],rank=hero.bond??0
        if((hero.battles??0)>=(rank+1)*r.bondKills&&buy('bond',r.bondCosts[rank])){hero.bond=rank+1;d.bondUp++;if(rank===9)d.bondTen++}
      }
      if(phase===4&&id%3===0){
        const item=r.mountPrices.findIndex((_,i)=>!owned.includes(i))
        if(item>=0&&buy('mount',r.mountPrices[item]))owned.push(item)
      }
      if(team.some(h=>h.hp>0)){
        for(const mode of guild.created?[0,1]:[0]){
          const attempts=phase===5+mode?2:1
          for(let i=0;i<attempts;i++){
            if(!buy(mode?'raid':'boss',r.entry[i]))break
            const hit=strike(team,mode,fortress(guild.gold).level,draw)
            d[mode?'raidRuns':'bossRuns']++
            d[mode?'raidDamage':'bossDamage']+=hit.damage
            fragments+=hit.drop;d.fragments+=hit.drop
          }
        }
        if(owned.length<r.mountPrices.length&&fragments>=r.fragments){
          owned.push(rollMount(owned,draw));fragments-=r.fragments;d.rolls++
        }
      }
      // Once the collection is full, rotate one workshop order per week.
      if(phase===6&&owned.length===r.mountPrices.length&&team.some(h=>h.hp>0)){
        const choices=['astralMount','armor','expedition','renown','forge'] as const
        let key:typeof choices[number]=choices[(Math.floor(day/7)+id)%choices.length]
        if((key==='astralMount'&&variants===owned.length)||(key==='armor'&&armors===owned.length))key='renown'
        // A surplus can substitute for gold in the same weekly forge order.
        if(fragments>=r.simulation.recycleAt)key='forge'
        const cost=key==='forge'&&fragments>=r.simulation.recycleAt?r.recycle:r.workshop[key]
        if((key!=='expedition'||guild.created)&&fragments>=cost.fragments&&buy(key,cost.gold)){
          if(key==='astralMount')variants++
          if(key==='armor')armors++
          fragments-=cost.fragments
          d.usedFragments+=cost.fragments
        }
      }
      d.stable=owned.length;d.slots=boxes;d.rank=prestige;d.leader=team[0].bond??0
      d.maxBonds=team.filter(h=>h.bond===10).length;d.guildLevel=fortress(guild.gold).level
      spent+=spending(d)
    }
  }
}
