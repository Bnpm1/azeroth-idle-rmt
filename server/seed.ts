import bcrypt from 'bcryptjs'
import {soul,c,b} from './combat'
import {play} from './game'
import type {DB} from './db'
import {addHero} from './world'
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
    function account(role:'ADMIN'|'USER',email:string,password:string){
      const user=Number(db.prepare('INSERT INTO users(email,hash,role,last_ms) VALUES(?,?,?,?)')
        .run(email,bcrypt.hashSync(password,10),role,now).lastInsertRowid)
      db.prepare('INSERT INTO wallets(user) VALUES(?)').run(user)
      move(db,user,b.demo.wallet,'demo_seed',email)
      play(db,user,{type:'state'})
      return user
    }
    const seller=account('ADMIN','admin@azeroth.local','Admin123!')
    const player=account('USER','demo@azeroth.local','Demo123!')
    function grant(user:number,r:number){
      return addHero(db,user,soul(c.heroes.find(h=>h.rarity===r)!.id))
    }
    for(const [rarity,price] of b.demo.offers){
      const item=grant(seller,rarity)
      trade(db,seller,{action:'list',item,version:0,currency:rarity>=4?'credits':'gold',price,buyout:price*2},now)
    }
    trade(db,seller,{action:'lot',lot:10000,price:b.demo.lotPrice},now)
    audit(db,player,'demo_heroes',{ids:[1,2,3,4].map(r=>grant(player,r))})
  }).immediate()
}
