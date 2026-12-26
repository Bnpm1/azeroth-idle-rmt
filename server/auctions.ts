import {z} from 'zod'
import type {DB} from './db'
import {b,type Gear} from './combat'
import {audit,check,move,policy} from './ledger'

export const index=z.number().int().nonnegative().safe()
const price=index.min(1).max(policy.maxPrice)
const ref={id:index,version:index}
export const auctionActions=[
  z.object({action:z.literal('list'),item:index,version:index,currency:z.enum(['gold','credits']),price,buyout:price.optional()}),
  z.object({action:z.literal('bid'),...ref,amount:price}),
  z.object({action:z.literal('buy'),...ref}),
  z.object({action:z.literal('cancel'),...ref})
] as const
type Request=z.infer<typeof auctionActions[number]>
type Auction={id:number,seller:number,item:number,itemVersion:number,price:number,buyout:number|null,
  currency:'gold'|'credits',expires_ms:number,version:number,bidder:number|null,bid:number}
type Offer=Auction & {data:string,slot:number,plus:number}
const stale='Oferta alterada ou encerrada. Atualize a lista.'

export function offers(db:DB){
  return db.prepare<[],Offer>(`SELECT a.*,i.slot,i.data,i.plus FROM auctions a
    JOIN inventory i ON i.id=a.item ORDER BY a.expires_ms,a.id`).all()
    .map(o=>({...o,data:JSON.parse(o.data) as Gear}))
}

function reserve(db:DB,a:Auction,user:number,amount:number){
  move(db,user,a.currency==='gold'?{gold:-amount,heldGold:amount}:{credits:-amount,escrow:amount},
    amount>0?'reserve':'release',a.id)
}
function close(db:DB,a:Auction,reason:'sale'|'cancel'|'expired'){
  check(db.prepare('DELETE FROM auctions WHERE id=? AND version=?').run(a.id,a.version).changes,stale)
  const owner=a.bidder??a.seller
  check(db.prepare(`UPDATE inventory SET user=?,version=version+1 WHERE id=? AND user=? AND version=?
    AND bound=0 AND binding='BoE' AND equipped IS NULL`).run(owner,a.item,a.seller,a.itemVersion).changes,stale)
  const fee=Math.floor(a.bid*Math.round(b.auctionFee*10000)/10000)
  if(a.bidder!==null){
    move(db,a.bidder,a.currency==='gold'?{heldGold:-a.bid}:{escrow:-a.bid},'purchase',a.id)
    move(db,a.seller,{[a.currency]:a.bid-fee},'proceeds',a.id)
  }
  audit(db,a.seller,reason,{id:a.id,item:a.item,buyer:a.bidder,currency:a.currency,price:a.bid,fee})
}
export function expire(db:DB){
  db.transaction(()=>{
    const rows=db.prepare<[number],Auction>('SELECT * FROM auctions WHERE expires_ms<=?').all(Date.now())
    for(const a of rows) close(db,a,a.bidder===null?'expired':'sale')
  }).immediate()
}

export function trade(db:DB,user:number,x:Request,now:number){
  check(db.inTransaction)
  if(x.action==='list'){
    check(!x.buyout||x.buyout>=x.price,'Compra imediata abaixo do lance mínimo')
    check(db.prepare<[number],{n:number}>('SELECT COUNT(*) n FROM auctions WHERE seller=?')
      .get(user)!.n<policy.maxListings,'Limite de anúncios atingido')
    check(db.prepare(`UPDATE inventory SET version=version+1 WHERE id=? AND user=? AND version=?
      AND bound=0 AND binding='BoE' AND equipped IS NULL AND NOT EXISTS
      (SELECT 1 FROM auctions WHERE item=inventory.id)`).run(x.item,user,x.version).changes,
      'Item vinculado, anunciado ou desatualizado')
    // Log IDs are never reused, including when the last listing closes.
    const id=audit(db,user,'list',x)
    db.prepare(`INSERT INTO auctions(id,seller,item,itemVersion,price,buyout,currency,expires_ms)
      VALUES(?,?,?,?,?,?,?,?)`).run(id,user,x.item,x.version+1,x.price,x.buyout??null,x.currency,now+policy.listingHours*3600000)
    return {id}
  }
  const a=db.prepare<[number],Auction>('SELECT * FROM auctions WHERE id=?').get(x.id)
  check(a && a.version===x.version && a.expires_ms>now,stale)
  if(x.action==='cancel'){
    check(a.seller===user && !a.bidder,'Não pode cancelar este anúncio')
    close(db,a,'cancel')
    return {id:a.id}
  }
  check(a.seller!==user,'Não é permitido comprar o próprio item')
  const amount=x.action==='buy'?a.buyout:x.amount
  check(amount!==null && amount>=Math.max(a.price,a.bid+policy.bidIncrement),'Lance insuficiente')
  check(!a.buyout||amount<=a.buyout,'Lance acima da compra imediata')
  if(a.bidder) reserve(db,a,a.bidder,-a.bid)
  reserve(db,a,user,amount)
  check(db.prepare('UPDATE auctions SET bid=?,bidder=?,version=version+1 WHERE id=? AND version=?')
    .run(amount,user,a.id,a.version).changes,stale)
  if(amount===a.buyout) close(db,{...a,bid:amount,bidder:user,version:a.version+1},'sale')
  return {id:a.id}
}
