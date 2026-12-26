import bcrypt from 'bcryptjs'
import {gear,c,b} from './combat'
import {play} from './game'
import type {DB} from './db'
import {World} from './world'
import {move,audit,check} from './ledger'
import {trade} from './auctions'

export function isDemo(db:DB){
  return !!db.prepare("SELECT 1 FROM transaction_logs WHERE action='demo_seed' LIMIT 1").get()
}
export function seed(db:DB){
  check(process.env.NODE_ENV!=='production')
  return db.transaction(()=>{
    if(isDemo(db))return
    check(!db.prepare('SELECT 1 FROM users LIMIT 1').get(),'Use um banco vazio para a demonstração')
    const now=Date.now()
    function account(role:'ADMIN'|'USER',email:string,password:string,index:number){
      const user=Number(db.prepare('INSERT INTO users(email,hash,role,last_ms) VALUES(?,?,?,?)')
        .run(email,bcrypt.hashSync(password,10),role,now).lastInsertRowid)
      db.prepare('INSERT INTO wallets(user) VALUES(?)').run(user)
      move(db,user,b.demo.wallet,'demo_seed',email)
      play(db,user,{type:'create',race:index,class:index,spec:0,name:c.names[index]})
      return new World(db,user,now)
    }
    const seller=account('ADMIN','admin@azeroth.local','Admin123!',0)
    const player=account('USER','demo@azeroth.local','Demo123!',1)
    for(const [rarity,price] of b.demo.offers){
      const item=seller.add(gear(b.demo.level,rarity,rarity===4?1:0,rarity===5?0:-1))
      trade(db,seller.user,{action:'list',item,version:0,currency:rarity>=4?'credits':'gold',price,buyout:price*2},now)
    }
    trade(db,seller.user,{action:'lot',lot:10000,price:b.demo.lotPrice},now)
    const items=[2,3,4,5].map(r=>player.add(gear(b.demo.level,r,r===4?1:0,r===5?0:-1)))
    audit(db,player.user,'demo_items',{items})
  }).immediate()
}
