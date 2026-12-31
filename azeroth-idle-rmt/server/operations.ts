import type {Express} from 'express'
import type {DB} from './db'
import {isIP} from 'node:net'
import type {IncomingMessage} from 'node:http'

export function clientAddress(req:IncomingMessage){
  const peer=req.socket.remoteAddress??'unknown'
  const incoming=req.headers['cf-connecting-ip']
  if(process.env.CLOUDFLARE_TUNNEL==='1' && peer==='127.0.0.1' && typeof incoming==='string' && isIP(incoming)) return incoming
  return peer
}
import {performance} from 'node:perf_hooks'

export class Limited extends Error {}
export class Quotas {
  private buckets=new Map<string,{end:number,count:number}>()
  private sweep=0
  take(key:string,limit:number,period=60000){
    const now=performance.now()
    if(now>=this.sweep){
      this.sweep=now+60000
      for(const [id,bucket] of this.buckets) if(bucket.end<=now) this.buckets.delete(id)
    }
    let bucket=this.buckets.get(key)
    if(!bucket||bucket.end<=now){
      bucket={end:now+period,count:0}
      this.buckets.set(key,bucket)
    }
    if(++bucket.count>limit) throw new Limited()
  }
}

export function operations(app:Express,db:DB){
  const counters={requests:0,errors:0,rejected:0,limited:0,httpMaxMs:0,ticks:0,tickMaxMs:0,
    tickOverruns:0,wsErrors:0,auctionErrors:0,webhookErrors:0}
  const origin=process.env.PUBLIC_URL?new URL(process.env.PUBLIC_URL).origin:null
  const sockets=origin?new URL(origin).origin.replace(/^http/,'ws'):'wss: ws:'
  const allowed=(value?:string)=>!value||!origin||value===origin
  const quotas=new Quotas()
  app.disable('x-powered-by')
  app.use((req,res,next)=>{
    const start=performance.now()
    res.on('finish',()=>{
      counters.requests++
      if(res.statusCode>=500) counters.errors++
      else if(res.statusCode>=400) counters.rejected++
      if(res.statusCode===429) counters.limited++
      if(req.path==='/api/stripe/webhook'&&res.statusCode>=400) counters.webhookErrors++
      counters.httpMaxMs=Math.max(counters.httpMaxMs,Math.ceil(performance.now()-start))
    })
    res.set({
      'X-Content-Type-Options':'nosniff',
      'X-Frame-Options':'DENY',
      'Referrer-Policy':'no-referrer',
      'Permissions-Policy':'camera=(), microphone=(), geolocation=()',
      'Content-Security-Policy':`default-src 'self'; connect-src 'self' ${sockets}; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; object-src 'none'; base-uri 'none'; form-action 'self'`
    })
    if(req.path.startsWith('/api/')) res.set('Cache-Control','no-store')
    if(!allowed(req.get('Origin'))){res.status(403).json({error:'Origem não autorizada'});return}
    next()
  })
  app.get('/healthz',(_req,res)=>res.json({status:'ok'}))
  app.get('/readyz',(_req,res)=>{
    try{
      db.prepare('SELECT id FROM users LIMIT 1').get()
      res.json({status:'ready'})
    }catch{res.status(503).json({status:'unavailable'})}
  })
  return {counters,quotas,allowed}
}
