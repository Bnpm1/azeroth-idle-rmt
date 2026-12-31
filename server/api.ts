import {mapSize,type Visitor} from '../shared/map'
import {isDemo} from './seed'
import {pix,notification} from './pix'
import {admin} from './admin'
import express from 'express'
import {createServer} from 'node:http'
import {fileURLToPath} from 'node:url'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import {WebSocket,WebSocketServer} from 'ws'
import {z} from 'zod'
import type {DB} from './db'
import {play} from './game'
import {RuleError,check,World} from './world'
import {c,heroName} from './combat'
import {gateway,webhook} from './payments'
import {economy} from './economy'
import {expire} from './auctions'
import {Limited,Quotas,operations,clientAddress} from './operations'

const credentials=z.object({
  email:z.string().trim().email().max(254).toLowerCase(),
  starterId:z.number().int().refine(id=>c.starterChoices.includes(id)).optional(),
  password:z.string().min(8).refine(p=>Buffer.byteLength(p)<=72)
})
class Unauthorized extends Error {}
function failure(e:unknown){
  if(e instanceof Limited) return {status:429,error:'Limite de solicitações. Aguarde para tentar novamente.'}
  if(e instanceof Unauthorized) return {status:401,error:'Credenciais inválidas'}
  if(e instanceof RuleError) return {status:409,error:e.message}
  if(e instanceof z.ZodError || e instanceof SyntaxError) return {status:400,error:'Dados inválidos'}
  console.error(JSON.stringify({event:'request_failure',kind:e instanceof Error?e.name:'unknown'}))
  return {status:500,error:'Erro interno'}
}

export function api(db:DB,secret:string,g=gateway()){
  const app=express()
  const {counters,quotas,allowed}=operations(app,db)
  app.post('/api/stripe/webhook',express.raw({type:'application/json',limit:'256kb'}),(req,res)=>{
    try{
      check(g&&Buffer.isBuffer(req.body),'Webhook não configurado')
      webhook(db,g,req.body,req.get('Stripe-Signature')??'')
      res.json({received:true})
    }catch(e){
      const error=failure(e)
      res.status(error.status).json(error)
    }
  })
  app.use(express.json({limit:'16kb'}))
  const invalidBody:express.ErrorRequestHandler=(err,_req,res,_next)=>{
    res.status(err.status===413?413:400).json({error:'Corpo inválido ou grande demais'})
  }
  app.use(invalidBody)
  const server=createServer(app)
  const ws=new WebSocketServer({server,path:'/ws',maxPayload:16384,verifyClient:(info:{origin:string})=>allowed(info.origin)})
  function verify(token:unknown){
    if(typeof token==='string'){
      try {
        const payload=jwt.verify(token,secret,{algorithms:['HS256']})
        if(typeof payload!=='string' && payload.sub && db.prepare('SELECT 1 FROM users WHERE id=? AND banned=0').get(payload.sub)) return Number(payload.sub)
      } catch(e){if(!(e instanceof jwt.JsonWebTokenError)) throw e}
    }
    throw new Unauthorized()
  }
  async function auth(type:string,body:unknown,ip:string){
    quotas.take('auth:'+ip,30)
    const {email,password,starterId}=credentials.parse(body)
    quotas.take('account:'+email,8)
    let id:number
    if(type==='register'){
      const hash=await bcrypt.hash(password,10)
      id=db.transaction(()=>{
        const r=db.prepare('INSERT OR IGNORE INTO users(email,hash,last_ms) VALUES(?,?,?)').run(email,hash,Date.now())
        check(r.changes,'E-mail em uso')
        db.prepare('INSERT INTO wallets(user) VALUES(?)').run(r.lastInsertRowid)
        const user=Number(r.lastInsertRowid)
        new World(db,user,Date.now(),starterId??c.starterChoices[0])
        return user
      }).immediate()
    } else {
      const row=db.prepare<[string],{id:number,hash:string}>('SELECT id,hash FROM users WHERE email=? AND banned=0').get(email)
      if(!row){
        await bcrypt.hash(password,10)
        throw new Unauthorized()
      }
      if(!await bcrypt.compare(password,row.hash)) throw new Unauthorized()
      id=row.id
    }
    const role=db.prepare<[number],{role:string}>('SELECT role FROM users WHERE id=?').get(id)!.role
    return {token:jwt.sign({role},secret,{subject:String(id),expiresIn:'1d'}),...play(db,id,{type:'state'})}
  }
  app.post('/api/pix/:provider/webhook',async(req,res)=>{
    try{
      await notification(db,req.params.provider,req.body,req.query['data.id'],key=>req.get(key)??'')
      res.json({received:true})
    }catch(e){const error=failure(e);res.status(error.status).json(error)}
  })
  app.post('/api/demo/simulate',async(req,res)=>{
    try{
      const user=verify(req.headers.authorization?.match(/^Bearer (.+)$/)?.[1])
      quotas.take('simulate:'+user,10)
      check(process.env.NODE_ENV==='development'&&isDemo(db),'Simulação indisponível')
      res.json(await admin(db,user,'simulate',{account:user,pack:req.body.pack,key:req.body.key},false))
    }catch(e){const error=failure(e);res.status(error.status).json(error)}
  })
  app.post('/api/checkout',async(req,res)=>{
    try{
      const user=verify(req.headers.authorization?.match(/^Bearer (.+)$/)?.[1])
      quotas.take('pay:'+user,10)
      res.json(req.body.provider==='stripe'?await economy(db,user,{...req.body,action:'checkout'},g):await pix(db,user,req.body))
    }catch(e){const error=failure(e);res.status(error.status).json(error)}
  })
  app.all('/api/admin/:route?',async(req,res)=>{
    try{
      const user=verify(req.headers.authorization?.match(/^Bearer (.+)$/)?.[1])
      if(!db.prepare("SELECT 1 FROM users WHERE id=? AND role='ADMIN'").get(user))return void res.sendStatus(403)
      check(['GET','POST'].includes(req.method))
      const read=req.method==='GET'
      res.json(await admin(db,user,req.params.route??'metrics',read?req.query:req.body,read))
    }catch(e){const error=failure(e);res.status(error.status).json(error)}
  })
  app.get('/api/ranking',(_req,res)=>res.json(db.prepare<[],{species:number,title:string|null,level:number}>(`SELECT json_extract(r.data,'$.species') species,json_extract(u.perks,'$.title') title,
    json_extract(h.state,'$.level') level FROM hunts h JOIN users u ON u.id=h.user
    JOIN heroes r ON r.user=h.user AND r.position=0 WHERE u.banned=0 ORDER BY level DESC,h.user LIMIT 100`).all().map(({species,...row})=>({...row,name:heroName(species)}))))
  app.get('/api/metrics',(req,res)=>{
    try{
      const user=verify(req.headers.authorization?.match(/^Bearer (.+)$/)?.[1])
      if(!db.prepare("SELECT 1 FROM users WHERE id=? AND role='ADMIN'").get(user)){
        res.sendStatus(403)
        return
      }
      res.json({...counters,connections:ws.clients.size,authenticated:sessions.size,
        uptimeSeconds:Math.floor(process.uptime()),rssBytes:process.memoryUsage().rss})
    }catch(e){const error=failure(e);res.status(error.status).json(error)}
  })
  app.get('/api/catalog',(_req,res)=>res.json(c))
  app.all('/api/:type',async(req,res)=>{
    const type=req.params.type
    if(req.method!=='POST' && !(['state','economy'].includes(type) && req.method==='GET')){
      res.sendStatus(405)
      return
    }
    try {
      if(type==='register'||type==='login') res.json(await auth(type,req.body,clientAddress(req)))
      else {
        const user=verify(req.headers.authorization?.match(/^Bearer (.+)$/)?.[1])
        quotas.take('user:'+user,1800)
        if(type==='economy') res.json(await economy(db,user,req.method==='GET'?{action:'view'}:req.body,g))
        else res.json(play(db,user,{...req.body,type,...(req.query.after?{after:Number(req.query.after)}:{})}))
      }
    } catch(e){
      const error=failure(e)
      res.status(error.status).json(error)
    }
  })
  app.use(express.static(fileURLToPath(new URL('../dist/',import.meta.url))))
  app.get('/admin',(_req,res)=>res.sendFile(fileURLToPath(new URL('../dist/index.html',import.meta.url))))
  const sessions=new Map<WebSocket,string>()
  const visitors=new Map<WebSocket,Visitor & {user:number,at:number}>()
  const pending=new Set<WebSocket>()
  ws.on('connection',(socket,request)=>{
    socket.on('pong',()=>pending.delete(socket))
    const timeout=setTimeout(()=>{if(!sessions.has(socket)) socket.close(1008)},30000)
    socket.on('error',()=>socket.terminate())
    socket.on('close',()=>{clearTimeout(timeout);sessions.delete(socket);visitors.delete(socket);pending.delete(socket)})
    const inbound=new Quotas()
    socket.on('message',async data=>{
      try {
        inbound.take('message',40,1000)
        const msg=z.object({type:z.string()}).passthrough().parse(JSON.parse(data.toString()))
        if(msg.type==='login'||msg.type==='register'){
          const result=await auth(msg.type,msg,clientAddress(request))
          if(socket.readyState!==WebSocket.OPEN) return
          sessions.set(socket,result.token)
          socket.send(JSON.stringify({type:msg.type,...result}))
        } else {
          const token=msg.type==='auth'?msg.token:sessions.get(socket)
          const id=verify(token)
          quotas.take('user:'+id,1800)
          if(msg.type==='position'){
            const pos=z.object({x:z.number().min(0).max(mapSize.x),y:z.number().min(0).max(mapSize.y)}).parse(msg)
            const h=db.prepare<[number],{species:number,shiny:number,zone:number,vip:number,mount:number,style:string|null,trail:number,prestige:number}>(`
              SELECT json_extract(h.data,'$.species') species,json_extract(h.data,'$.shiny') shiny,
                CASE WHEN json_extract(t.state,'$.auto') OR json_extract(t.state,'$.rest') THEN -1
                  ELSE coalesce(json_extract(t.state,'$.legacy.equipped'),-1) END mount,
                json_extract(t.state,'$.legacy.workshop.styles.' || coalesce(json_extract(t.state,'$.legacy.equipped'),-1)) style,
                coalesce(json_extract(t.state,'$.legacy.workshop.trail'),-1) trail,
                coalesce(json_extract(t.state,'$.legacy.prestige'),0) prestige,json_extract(t.state,'$.zone') zone,coalesce(v.expires_ms,0)>unixepoch()*1000 vip
              FROM heroes h JOIN hunts t ON t.user=h.user LEFT JOIN vip v ON v.user=h.user
              WHERE h.user=? AND h.position IS NOT NULL ORDER BY h.hp>0 DESC,h.position LIMIT 1`).get(id)
            if(h)visitors.set(socket,{at:Date.now(),user:id,...pos,zone:h.zone,name:(c.heroes[h.species]?.name??c.starter)+' #'+id,
              mount:h.mount,style:h.mount>=0&&h.style?JSON.parse(h.style):undefined,trail:h.trail,prestige:h.prestige,vip:!!h.vip,id:h.species,shiny:!!h.shiny})
            return
          }
          if(msg.type==='economy'){
            const result=await economy(db,id,msg,g)
            if(socket.readyState===WebSocket.OPEN) socket.send(JSON.stringify({type:'economy',result}))
            return
          }
          const result=play(db,id,msg.type==='auth'?{type:'state'}:msg)
          sessions.set(socket,String(token))
          socket.send(JSON.stringify({type:msg.type,...result}))
        }
      } catch(e){
        counters.wsErrors++
        if(socket.readyState===WebSocket.OPEN) socket.send(JSON.stringify({type:'error',...failure(e)}))
      }
    })
  })
  const timer=setInterval(()=>{
    const start=performance.now()
    try{expire(db)}catch{counters.auctionErrors++;console.error('Falha ao liquidar leilões')}
    for(const [socket,v] of visitors)if(Date.now()-v.at>3000)visitors.delete(socket)
    const frames=new Map<number,string>()
    for(const [socket,token] of sessions){
      if(socket.readyState!==WebSocket.OPEN) continue
      if(socket.bufferedAmount>1048576){socket.terminate();continue}
      try {
        const user=verify(token)
        if(!frames.has(user)) frames.set(user,JSON.stringify({type:'tick',...play(db,user,{type:'tick'})}))
        socket.send(frames.get(user)!)
        const me=visitors.get(socket)
        if(me){
          const players=Array.from(visitors.values()).filter(v=>v.zone===me.zone&&v.user!==user).map(({user,at,...v})=>v)
          socket.send(JSON.stringify({type:'presence',players}))
        }
      } catch(e){
        counters.wsErrors++
        socket.send(JSON.stringify({type:'error',...failure(e)}))
        socket.close(1008)
      }
    }
    const ms=Math.ceil(performance.now()-start)
    counters.ticks++
    counters.tickMaxMs=Math.max(ms,counters.tickMaxMs)
    if(ms>1000) counters.tickOverruns++
  },1000)
  const heartbeat=setInterval(()=>{
    for(const socket of ws.clients){
      if(pending.has(socket)) socket.terminate()
      else if(socket.readyState===WebSocket.OPEN){
        pending.add(socket)
        socket.ping()
      }
    }
  },30000)
  heartbeat.unref()
  server.on('close',()=>clearInterval(heartbeat))
  timer.unref()
  server.on('close',()=>clearInterval(timer))
  return Object.assign(server,{shutdown(){
    clearInterval(timer)
    clearInterval(heartbeat)
    for(const socket of ws.clients) socket.close(1001,'Reiniciando')
    ws.close()
    server.close()
    setTimeout(()=>{
      for(const socket of ws.clients) socket.terminate()
      server.closeAllConnections()
    },15000).unref()
  }})
}
