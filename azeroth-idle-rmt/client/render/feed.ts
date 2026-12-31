import {distinction} from '../../shared/discoveries'
import {revealAt} from './timing'

import type {Summary} from '../session'

export type Sample=Summary & {beat:NonNullable<Summary['beat']>}
export class Feed {
  samples:Sample[]=[]
  latest?:Sample
  receivedAt=0
  reset(){
    this.latest=undefined
    this.samples=[]
    this.receivedAt=0
  }
  add(data:Summary,time:number){
    const b=data.beat
    if(!b||b.at<=(this.latest?.beat.at??0))return
    if(time-this.receivedAt>5000||this.latest?.beat.zone!==b.zone)this.samples=[]
    this.latest={...data,beat:b}
    this.receivedAt=time
    this.samples.push(this.latest)
    if(this.samples.length>60)this.samples.shift()
  }
  rates(time=this.receivedAt){
    const samples=time-this.receivedAt>5000?[]:this.samples
    const sum=(pick:(v:Sample)=>number)=>samples.reduce((n,v)=>n+pick(v),0)
    const span=samples.length?(samples.at(-1)!.beat.at-samples[0].beat.at)/1000+1:0
    const seconds=span||1
    return {net:Math.round(3600*sum(v=>v.gold-(v.spent??0))/seconds),dps:Math.round(sum(v=>v.beat.dealt)/seconds),gold:Math.round(3600*sum(v=>v.gold)/seconds),
      xp:Math.round(3600*sum(v=>v.gainedXP)/seconds),kills:sum(v=>v.kills),drops:sum(v=>v.drops),
      potions:sum(v=>v.potions),orbs:sum(v=>v.attempts),span}
  }
}

// Prefer exceptional finds through their whole reveal window, newest on ties.
export function featured(feed:Feed,now:number){
  let best:Sample|undefined,rank=-1
  if(!feed.latest)return
  for(let i=feed.samples.length-1;i>=0;i--){
    const item=feed.samples[i]
    const age=now-feed.receivedAt+feed.latest.beat.at-item.beat.at
    if(age>=5000)break
    if(age<revealAt||!item.highlights?.length)continue
    const value=distinction(item.highlights[0])
    if(value>rank&&age<(value?5000:2800)){best=item;rank=value}
  }
  return best
}
