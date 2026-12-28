import assert from 'node:assert/strict'
import {rules,rollMount} from '../shared/legacy'
import type {Batch} from './long-run'
import {stream} from './population'
import {legacySeed} from './legacy-policy'

// Replay the independent reward stream against recorded entries. Validate
// paid attempts, ownership and each player's fragment balance separately.
export function mountAudit(seed:number,players:Batch['rows']){
  const slots=()=>rules.mountWeights.map(()=>0)
  const bought=slots(),rolled=slots(),first=slots()
  let bossDrops=0,raidDrops=0,complete=0,remaining=0
  for(const player of players){
    const draw=stream(legacySeed(seed+player.id))
    const owned:number[]=[]
    let unspent=0,firstRoll=true,variants=0,armors=0
    for(const d of player.days){
      if(d.mount){
        const id=rules.mountPrices.indexOf(d.mount)
        assert(id>=0&&!owned.includes(id))
        owned.push(id)
        bought[id]++
      }
      let drops=0
      for(const [mode,count] of [d.bossRuns,d.raidRuns].entries()){
        assert(Number.isInteger(count)&&count>=0&&count<=rules.entry.length)
        const cost=rules.entry.slice(0,count).reduce((n,x)=>n+x,0)
        assert.equal(cost,mode?d.raid:d.boss)
        for(let i=0;i<count;i++){
          if(draw(100)>=rules.targets[mode].drop)continue
          drops++
          if(mode)raidDrops++
          else bossDrops++
        }
      }
      assert.equal(drops,d.fragments)
      unspent+=drops
      for(let i=0;i<d.rolls;i++){
        assert(unspent>=rules.fragments)
        const id=rollMount(owned,draw)
        assert(!owned.includes(id))
        if(firstRoll)first[id]++
        firstRoll=false
        owned.push(id)
        rolled[id]++
        unspent-=rules.fragments
      }
      let used=0
      for(const key of Object.keys(rules.workshop) as (keyof typeof rules.workshop)[]){
        if(!d[key])continue
        const cost=key==='forge'&&d[key]===rules.recycle.gold?rules.recycle:rules.workshop[key]
        assert.equal(d[key],cost.gold)
        assert.equal(owned.length,rules.mountWeights.length)
        assert.equal(used,0)
        used+=cost.fragments
        if(key==='astralMount')assert(++variants<=owned.length)
        if(key==='armor')assert(++armors<=owned.length)
      }
      assert.equal(d.usedFragments,used)
      unspent-=used
      assert(unspent>=0)
    }
    remaining+=unspent
    if(owned.length===rules.mountPrices.length)complete++
  }
  return {bought,rolled,first,bossDrops,raidDrops,complete,remaining}
}
