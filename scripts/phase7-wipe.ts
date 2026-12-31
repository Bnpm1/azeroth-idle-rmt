import {b,c,encounter,fight,initial,roll,soul,stats,zoneBand} from '../server/combat'
import {stream} from './population'

export function survival(){
  const results=['1–19','20–49','50–67','68–75','76–80'].map(name=>({name,trials:0,normal:0,high:0}))
  for(const z of c.zones){
    if(z.min<=12)continue
    const r=results[zoneBand(z.id)]
    for(let i=0;i<100;i++){
      r.trials++
      const draw=stream(7331+z.id*100+i)
      const souls=Array.from({length:b.teamLimit},()=>soul(0,false,{...roll(draw),p:3}))
      for(const gap of [0,12]){
        const level=z.min-gap
        const s=initial()
        s.zone=z.id;s.level=level;s.threshold=70
        s.potion=b.potions.filter(v=>v.min<=level).length-1
        s.potions[s.potion]=1000
        const team=souls.map((data,id)=>{
          const attributes=stats(data,level)
          return {data,stats:attributes,hp:attributes[0],id,user:i,position:id,version:0,listed:0,locked:0}
        })
        const rng=stream(82714+z.id*100+i)
        for(let t=0;t<180&&!s.rest;t++){
          s.enemy??=encounter(z.id,level,false,1,rng)
          if(fight(s,team))s.enemy=null
        }
        if(s.rest)r[gap?'high':'normal']++
      }
    }
  }
  return results
}
