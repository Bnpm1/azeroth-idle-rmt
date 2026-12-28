import {optsIn,needsSecondRun} from './ward-rates'
import {horizon} from './long-run'
import {writeFileSync,existsSync,renameSync} from 'node:fs'
import {burn,cohort,distribution,sum} from './phase7'
import cfg from './phase5-scenario.json'

const [dir,start,stride,...seeds]=process.argv.slice(2).filter(v=>v!=='--sensitivity-off'&&v!=='--resume')
const off=process.argv.includes('--sensitivity-off')
for(let task=Number(start);task<cfg.groups*seeds.length;task+=Number(stride)){
  const group=Math.floor(task/seeds.length),seed=Number(seeds[task%seeds.length])
  if(off&&!needsSecondRun(group))continue
  const file=dir+'/'+task+'.json'
  if(process.argv.includes('--resume')&&existsSync(file))continue
  const counts=distribution()
  const rows=cohort(group,horizon,counts,seed,!off&&optsIn(group,80)).map(({id,profile,gold,days})=>({
    id,profile,gold,days:days.map(d=>({
      astralMount:d.astralMount,armor:d.armor,expedition:d.expedition,renown:d.renown,forge:d.forge,usedFragments:d.usedFragments,
      stable:d.stable,slots:d.slots,rank:d.rank,leader:d.leader,maxBonds:d.maxBonds,guildLevel:d.guildLevel,bondUp:d.bondUp,bondTen:d.bondTen,
      bond:d.bond,prestige:d.prestige,expansion:d.expansion,guild:d.guild,boss:d.boss,raid:d.raid,mount:d.mount,
      fragments:d.fragments,rolls:d.rolls,bossRuns:d.bossRuns,raidRuns:d.raidRuns,bossDamage:d.bossDamage,raidDamage:d.raidDamage,
      issued:d.gold,burned:burn(d),transfer:d.net,potions:sum(d.potions),orbs:sum(d.orbs),
      training:d.train,upkeep:d.upkeep,temple:d.temple,wards:d.wards,wardGold:d.wardGold,fees:d.fees,kills:d.kills,captures:d.captures,
      p5:d.p5,astral:d.rare[2],full:d.full,released:d.released,level:d.levels
    }))
  }))
  writeFileSync(file+'.tmp',JSON.stringify({seed,group,rows,counts}));renameSync(file+'.tmp',file)
  console.log(new Date().toISOString(),seed,group)
}
