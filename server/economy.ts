import {filters,type Filters} from '../shared/filters'
import {isDemo} from './seed'
import {extras,extra,perks,grant,missions} from './perks'
import {createHash} from 'node:crypto'
import {z} from 'zod'
import type {DB} from './db'
import {audit,check,day,getPass,move,policy,savePass,seasonAt,seasonMs,wallet} from './ledger'
import {auctionActions,expire,index,offers,trade} from './auctions'
import {checkout,newOrder,type Gateway,type Order} from './payments'
import {World} from './world'

const input=z.discriminatedUnion('action',[
  ...auctionActions,...extras,
  z.object({action:z.literal('elite'),season:index}),
  z.object({action:z.literal('vip'),version:index}),
  z.object({action:z.literal('premium'),season:index}),
  z.object({action:z.literal('claim'),season:index,tier:index,premium:z.boolean()}),
  z.object({action:z.literal('checkout'),pack:index}),
  z.object({action:z.literal('withdraw'),amount:index.min(policy.withdrawMin).max(policy.withdrawMax),
    method:z.enum(['pix','transfer']).default('pix'),pix:z.string().trim().min(5).max(100).regex(/^[\w.@+\-]+$/)}),
  z.object({action:z.literal('review'),id:index,version:index,
    decision:z.enum(['processing','paid','rejected']),proof:z.string().trim().min(6).max(100).optional()})
])
type Command=z.infer<typeof input>
type Withdrawal={id:number,user:number,amount:number,cents:number,pix:string,method:string,created:number,
  admin:number|null,proof:string|null,version:number,state:'pending'|'processing'|'rejected'|'paid'}
const isAdmin=(db:DB,user:number)=>!!db.prepare("SELECT 1 FROM users WHERE id=? AND role='ADMIN'").get(user)
const vip=(db:DB,user:number)=>db.prepare<[number],{expires_ms:number,version:number}>(
  'SELECT * FROM vip WHERE user=?').get(user)??{expires_ms:0,version:0}

function review(db:DB,user:number,x:Extract<Command,{action:'review'}>){
  check(isAdmin(db,user),'Acesso negado')
  const w=db.prepare<[number],Withdrawal>('SELECT * FROM withdrawals WHERE id=?').get(x.id)
  check(w&&w.user!==user&&w.version===x.version,'Saque indisponível')
  if(w.state==='pending') check(x.decision!=='paid','Assuma o saque antes de pagar')
  else check(w.state==='processing'&&w.admin===user&&x.decision!=='processing','Saque já processado ou reservado')
  const proof=x.decision==='paid'?x.proof?.toUpperCase():null
  if(x.decision==='paid') check(proof&&!db.prepare('SELECT 1 FROM withdrawals WHERE proof=?').get(proof),'Informe um comprovante único')
  check(db.prepare('UPDATE withdrawals SET state=?,admin=?,proof=?,version=version+1 WHERE id=? AND version=?')
    .run(x.decision,user,proof??null,w.id,x.version).changes)
  if(x.decision!=='processing') move(db,w.user,{escrow:-w.amount,credits:x.decision==='rejected'?w.amount:0},'withdrawal_'+x.decision,w.id)
  audit(db,w.user,'withdrawal_status',{id:w.id,state:x.decision,admin:user})
  return {id:w.id}
}

function execute(db:DB,user:number,x:Command,now:number){
  switch(x.action){
    case 'shop':case 'use':case 'redeem':return extra(db,user,x)
    case 'withdraw':{
      const gross=Math.floor(x.amount*policy.centsPerCredit/policy.unitsPerCredit)
      const cents=Math.floor(gross*Math.round((1-policy.withdrawFee)*10000)/10000)
      check(cents>0)
      const id=Number(db.prepare(`INSERT INTO withdrawals(user,amount,cents,pix,created,state,method,fee)
        VALUES(?,?,?,?,?,'pending',?,?)`).run(user,x.amount,cents,x.pix,now,x.method,gross-cents).lastInsertRowid)
      move(db,user,{credits:-x.amount,escrow:x.amount},'withdrawal_request',id)
      return {id}
    }
    case 'review':return review(db,user,x)
    case 'checkout':return newOrder(db,user,x.pack)
    case 'vip':{
      const prev=vip(db,user)
      check(prev.version===x.version,'VIP desatualizado')
      const end=Math.max(prev.expires_ms,now)+policy.vipDays*day
      move(db,user,{gems:-policy.vipGems},'vip_purchase',end)
      check(db.prepare(`INSERT INTO vip(user,expires_ms,version) VALUES(?,?,1)
        ON CONFLICT(user) DO UPDATE SET expires_ms=excluded.expires_ms,version=version+1 WHERE version=?`)
        .run(user,end,x.version).changes)
      return {end}
    }
    case 'elite':
    case 'premium':
    case 'claim':{
      check(seasonAt(now)===x.season,'Temporada encerrada')
      const p=getPass(db,user,x.season)
      if(x.action==='elite'){
        check(p.premium<2)
        move(db,user,{gems:-(policy.eliteGems-(p.premium?policy.premiumGems:0))},'elite',p.season)
        p.premium=2
        p.xp+=policy.eliteLevels*policy.pointsPerTier
      }else if(x.action==='premium'){
        check(!p.premium,'Passe já ativo')
        move(db,user,{gems:-policy.premiumGems},'premium_purchase',p.season)
        p.premium=1
      }else{
        const rewards=x.premium?policy.premiumGemsByTier:policy.freeGems
        const key=(x.premium?'premium':'free')+x.tier
        const claimed:string[]=JSON.parse(p.claimed)
        check(!x.premium||p.premium,'Passe premium necessário')
        check(rewards[x.tier]&&p.xp>=(x.tier+1)*policy.pointsPerTier,'Nível bloqueado')
        check(!claimed.includes(key),'Recompensa já coletada')
        move(db,user,{gems:rewards[x.tier]},'pass_reward',p.season+'-'+key)
        grant(db,user,x.tier,x.premium,now)
        p.claimed=JSON.stringify([...claimed,key])
      }
      savePass(db,user,p)
      return {season:p.season}
    }
    default:return trade(db,user,x,now)
  }
}

function snapshot(db:DB,user:number,g?:Gateway,f:Filters={}){
  const now=Date.now(),season=seasonAt(now),p=getPass(db,user,season)
  const admin=isAdmin(db,user)
  const queue=admin?db.prepare<[],Withdrawal>(
    "SELECT * FROM withdrawals WHERE state IN ('pending','processing') ORDER BY created").all():[]
  const history=db.prepare<[number],{at_ms:number,action:string,details:string}>(`SELECT at_ms,action,details
    FROM transaction_logs WHERE user=? AND json_type(details,'$.delta')='object' ORDER BY id DESC LIMIT 40`).all(user)
    .map(h=>({at:h.at_ms,action:h.action,delta:JSON.parse(h.details).delta as Record<string,number>}))
  return {
    demo:process.env.NODE_ENV==='development'&&isDemo(db),
    holds:db.prepare<[number],{id:number,amount:number,until:number}>('SELECT id,amount,until FROM holds WHERE user=? ORDER BY until').all(user),
    sales:db.prepare<[number],{at:number,id:number,price:number,fee:number,currency:string,name:string}>(`SELECT at_ms at,
      json_extract(details,'$.id') id,json_extract(details,'$.price') price,json_extract(details,'$.fee') fee,
      json_extract(details,'$.currency') currency,json_extract(details,'$.name') name
      FROM transaction_logs WHERE user=? AND action='sale' ORDER BY transaction_logs.id DESC LIMIT 100`).all(user),
    perks:perks(db,user),missions:missions(perks(db,user),now),
    providers:[...(g?['stripe']:[]),...(process.env.MP_TOKEN&&process.env.MP_WEBHOOK_SECRET?['mp']:[]),
      ...(process.env.ASAAS_KEY&&process.env.ASAAS_WEBHOOK_TOKEN&&process.env['ASAAS_CUSTOMER_'+user]?['asaas']:[])],
    user,admin,queue,now,wallet:{...wallet(db,user),...db.prepare<[number],{available_balance:number,escrow_balance:number}>('SELECT available_balance,escrow_balance FROM rmt_wallets WHERE user=?').get(user)!},vip:vip(db,user),offers:offers(db,f),paymentsEnabled:!!g,
    pass:{...p,claimed:JSON.parse(p.claimed) as string[],ends:(season+1)*seasonMs},
    orders:db.prepare<[number],Omit<Order,'url'|'session'>>(`SELECT id,user,cents,credits,gems,provider,state,version,created
      FROM payments WHERE user=? ORDER BY created DESC LIMIT 30`).all(user),
    withdrawals:db.prepare<[number],Withdrawal>('SELECT * FROM withdrawals WHERE user=? ORDER BY created DESC LIMIT 30').all(user),
    history
  }
}
export type Economy=ReturnType<typeof snapshot>

export async function economy(db:DB,user:number,body:unknown,g?:Gateway){
  const base=z.object({action:z.string(),key:z.string().uuid().optional()}).parse(body)
  expire(db)
  if(base.action==='view') return db.transaction(()=>snapshot(db,user,g,z.object({filters:filters.optional()}).parse(body).filters))()
  if(base.action==='resume'){
    check(g,'Pagamentos indisponíveis')
    return checkout(db,user,z.object({id:z.string().uuid()}).parse(body).id,g)
  }
  const x=input.parse(body)
  check(base.key,'Chave de idempotência obrigatória')
  const key=base.key
  if(x.action==='checkout') check(g,'Pagamentos indisponíveis')
  const payload=createHash('sha256').update(JSON.stringify(x)).digest('hex')
  const now=Date.now()
  if(['claim','premium','vip','elite','use'].includes(x.action)) db.transaction(()=>new World(db,user,now).settle()).immediate()
  const result=db.transaction(()=>{
    const existing=db.prepare<[number,string],{payload:string,response:string}>(
      'SELECT payload,response FROM requests WHERE user=? AND key=?').get(user,key)
    if(existing){
      check(existing.payload===payload,'Chave já usada com outros dados')
      return JSON.parse(existing.response) as {id:string}
    }
    const response=execute(db,user,x,now)
    db.prepare('INSERT INTO requests VALUES(?,?,?,?)').run(user,key,payload,JSON.stringify(response))
    audit(db,user,'economy_'+x.action,{key,response,...(x.action==='use'||x.action==='claim'?{command:x}:{})})
    return response
  }).immediate()
  if(x.action==='checkout'&&g&&'id' in result) return checkout(db,user,String(result.id),g)
  return result
}
