import {matches,type Filters} from '../../shared/filters'
import {z} from 'zod'
import type {DB} from '../db'
import {b,c,readSoul} from '../combat'
import {audit,check,move,policy} from '../ledger'

export const index=z.number().int().nonnegative().safe()
const price=index.min(1).max(policy.maxPrice)
const ref={id:index,version:index}
export const auctionActions=[
  z.object({action:z.literal('list'),item:index,version:index,currency:z.enum(['gold','credits']),price,buyout:price.optional()}),
  z.object({action:z.literal('lot'),lot:z.union([z.literal(10000),z.literal(50000),z.literal(100000)]),price}),
  z.object({action:z.literal('bid'),...ref,amount:price}),
  z.object({action:z.literal('buy'),...ref}),
  z.object({action:z.literal('cancel'),...ref})
] as const
type Request=z.infer<typeof auctionActions[number]>
type Auction={lot:number,id:number,seller:number,item:number,itemVersion:number,price:number,buyout:number|null,
  currency:'gold'|'credits',expires_ms:number,version:number,bidder:number|null,bid:number}
type Offer=Auction & {data:string}
const stale='Oferta alterada ou encerrada. Atualize a lista.'

export function offers(db:DB,f:Filters={}){
  return db.prepare<[],Offer>(`SELECT a.*,i.data FROM auctions a
    LEFT JOIN heroes i ON i.id=a.item ORDER BY a.expires_ms,a.id`).all()
    .map(o=>({...o,data:o.lot?null:readSoul(o.data)}))
    .filter(o=>matches(o.data,f))
}

function reserve(db:DB,a:Auction,user:number,amount:number){
  move(db,user,a.currency==='gold'?{gold:-amount,heldGold:amount}:{credits:-amount,escrow:amount},
    amount>0?'reserve':'release',a.id)
}
export function auctionFee(price:number,credits:boolean,vip:boolean){
  const rate=credits?policy.rake:vip?policy.vipFee:b.auctionFee
  return Math.ceil(price*Math.round(rate*10000)/10000)
}
function close(db:DB,a:Auction,reason:'sale'|'cancel'|'expired'){
  check(db.prepare('DELETE FROM auctions WHERE id=? AND version=?').run(a.id,a.version).changes,stale)
  const owner=a.bidder??a.seller
  if(a.lot){
    move(db,a.seller,{heldGold:-a.lot},'lot_close',a.id)
    move(db,owner,{gold:a.lot},'lot_delivery',a.id)
  }else check(db.prepare(`UPDATE heroes SET user=?,version=version+1 WHERE id=? AND user=? AND version=?
    AND locked=0 AND json_extract(data,'$.species')>=0 AND position IS NULL`).run(owner,a.item,a.seller,a.itemVersion).changes,stale)
  const vip=db.prepare('SELECT 1 FROM vip WHERE user=? AND expires_ms>?').get(a.seller,Date.now())
  const fee=auctionFee(a.bid,a.currency==='credits',!!vip)
  if(a.bidder!==null){
    move(db,a.bidder,a.currency==='gold'?{heldGold:-a.bid}:{escrow:-a.bid},'purchase',a.id)
    if(a.currency==='credits'){
      const until=Date.now()+policy.holdHours*3600000
      db.prepare('INSERT INTO holds VALUES(?,?,?,?)').run(a.id,a.seller,a.bid-fee,until)
      move(db,a.seller,{escrow:a.bid-fee},'proceeds',a.id)
    }else move(db,a.seller,{gold:a.bid-fee},'proceeds',a.id)
  }
  const name=a.lot?c.commerce.lot+' '+a.lot:readSoul(db.prepare<[number],{data:string}>('SELECT data FROM heroes WHERE id=?').get(a.item)!.data).name
  audit(db,a.seller,reason,{name,id:a.id,item:a.item,buyer:a.bidder,currency:a.currency,price:a.bid,fee})
}
export function expire(db:DB){
  db.transaction(()=>{
    const due=db.prepare<[number],{id:number,user:number,amount:number}>('SELECT * FROM holds WHERE until<=?').all(Date.now())
    for(const h of due){
      check(db.prepare('DELETE FROM holds WHERE id=?').run(h.id).changes)
      move(db,h.user,{escrow:-h.amount,credits:h.amount},'mature',h.id)
    }
    const rows=db.prepare<[number],Auction>('SELECT * FROM auctions WHERE expires_ms<=?').all(Date.now())
    for(const a of rows) close(db,a,a.bidder===null?'expired':'sale')
  }).immediate()
}

function bounds(db:DB,item:number,currency:string){
  const rarity=db.prepare("SELECT json_extract(data,'$.rarity') FROM heroes WHERE id=?").pluck().get(item)
  check(typeof rarity==='number')
  return currency==='gold'?[1,policy.goldLimitByRarity[rarity]]:policy.heroCredits
}

export function trade(db:DB,user:number,x:Request,now:number){
  check(db.inTransaction)
  if(x.action==='lot'){
    const [min,max]=policy.bounds[x.lot]
    check(x.price>=min&&x.price<=max)
    check(db.prepare<[number],{n:number}>('SELECT COUNT(*) n FROM auctions WHERE seller=?').get(user)!.n<policy.maxListings)
    const id=audit(db,user,'lot',x)
    move(db,user,{gold:-x.lot,heldGold:x.lot},'lot_hold',id)
    db.prepare(`INSERT INTO auctions(id,seller,lot,price,buyout,currency,expires_ms)
      VALUES(?,?,?,?,?,'credits',?)`).run(id,user,x.lot,x.price,x.price,now+policy.listingHours*3600000)
    return {id}
  }
  if(x.action==='list'){
    const [min,max]=bounds(db,x.item,x.currency)
    check(x.price>=min&&(x.buyout??x.price)<=max,'Preço fora da faixa '+min+'–'+max)
    check(!x.buyout||x.buyout>=x.price,'Compra imediata abaixo do lance mínimo')
    check(db.prepare<[number],{n:number}>('SELECT COUNT(*) n FROM auctions WHERE seller=?')
      .get(user)!.n<policy.maxListings,'Limite de anúncios atingido')
    check(db.prepare(`UPDATE heroes SET version=version+1 WHERE id=? AND user=? AND version=?
      AND locked=0 AND json_extract(data,'$.species')>=0 AND position IS NULL AND NOT EXISTS
      (SELECT 1 FROM auctions WHERE item=heroes.id)`).run(x.item,user,x.version).changes,
      'Herói ativo, protegido, anunciado ou desatualizado')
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
  const [min,max]=a.lot?policy.bounds[a.lot as 10000|50000|100000]:bounds(db,a.item,a.currency)
  check(amount>=min&&amount<=max)
  if(a.bidder) reserve(db,a,a.bidder,-a.bid)
  reserve(db,a,user,amount)
  check(db.prepare('UPDATE auctions SET bid=?,bidder=?,version=version+1 WHERE id=? AND version=?')
    .run(amount,user,a.id,a.version).changes,stale)
  if(amount===a.buyout) close(db,{...a,bid:amount,bidder:user,version:a.version+1},'sale')
  return {id:a.id}
}
