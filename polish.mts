import {api} from './azeroth-idle-rmt/server/api'
import {openDB} from './azeroth-idle-rmt/server/db'
import {seed} from './azeroth-idle-rmt/server/seed'
import {addHero} from './azeroth-idle-rmt/server/world'
import {initial,soul,stats} from './azeroth-idle-rmt/server/combat'
import {randomUUID} from 'node:crypto'
const db=openDB()
seed(db)
const state={...initial(),zone:15,level:78,enemy:{species:80,shiny:false,hp:9000000,max:9000000,damage:320},potions:[1,1,1,1,1,150],potion:5,orbs:[1,1,1,77],orb:3,templeUntil:Date.now()+450000}
db.prepare('UPDATE hunts SET state=? WHERE user=2').run(JSON.stringify(state))
db.prepare('UPDATE heroes SET position=NULL WHERE user=2').run()
for(const [j,i] of [57,77,85,46,71,74].entries()){
 const d=soul(i,j===1)
 const id=addHero(db,2,d,78)
 db.prepare('UPDATE heroes SET position=? WHERE id=?').run(j,id)
}
for(let i=0;i<489;i++)addHero(db,2,soul(i%92,false,{p:4,purity:95,ivs:[28,27,28,26],nature:0}),78)
api(db,randomUUID()).listen(4130,'127.0.0.1')
