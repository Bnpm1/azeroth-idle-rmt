import {once} from 'node:events'
import {randomBytes} from 'node:crypto'
import {mkdtempSync,rmSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {setTimeout as delay} from 'node:timers/promises'
import {WebSocket} from 'ws'
import jwt from 'jsonwebtoken'
import {api} from '../server/api'
import {openDB} from '../server/db'
import {play} from '../server/game'
import {day} from '../server/ledger'
import {b} from '../server/combat'

const users=Number(process.env.LOAD_USERS??50)
if(!Number.isInteger(users)||users<1||users>500) throw Error('LOAD_USERS deve estar entre 1 e 500')
const dir=mkdtempSync(join(tmpdir(),'idle-load-'))
const db=openDB(join(dir,'load.sqlite'))
const secret=randomBytes(32).toString('hex')
const server=api(db,secret)
const clients:WebSocket[]=[]
const times:number[]=[], reconnect:number[]=[],tickIntervals:number[]=[]
const ticks=Array<number>(users).fill(0)
let failures=0
const stats=(values:number[])=>{
  const sorted=values.slice().sort((a,b)=>a-b)
  const at=(p:number)=>Math.ceil(sorted[Math.ceil(sorted.length*p)-1]??0)
  return {n:values.length,medianMs:at(.5),p95Ms:at(.95),maxMs:at(1)}
}
try{
  const tokens=Array.from({length:users},(_,i)=>{
    const id=i+1
    db.prepare("INSERT INTO users(email,hash,role,last_ms) VALUES(?,'load',?,?)").run('u'+i,i===0?'ADMIN':'USER',Date.now())
    db.prepare('INSERT INTO wallets(user) VALUES(?)').run(id)
    for(let j=0;j<5;j++) play(db,id,{type:'create',race:i%8,class:(i+j)%9,spec:j%3,name:'Hero'+j})
    if(i%2) db.prepare('INSERT INTO vip(user,expires_ms) VALUES(?,?)').run(id,Date.now()+day)
    return jwt.sign({sub:String(id)},secret,{expiresIn:'5m'})
  })
  server.listen(0,'127.0.0.1')
  await once(server,'listening')
  const address=server.address()
  if(!address||typeof address==='string') throw Error()
  const host='127.0.0.1:'+address.port
  async function get(i:number,path:string){
    const response=await fetch('http://'+host+'/api/'+path,{headers:{Authorization:'Bearer '+tokens[i]},signal:AbortSignal.timeout(30000)})
    if(!response.ok) throw Error('HTTP '+response.status)
    return response.json()
  }
  const offline=Math.min(8,users)
  db.prepare('UPDATE users SET last_ms=? WHERE id<=?').run(Date.now()-day*2,offline)
  await Promise.all(tokens.map(async(token,i)=>{
    const start=performance.now()
    const socket=new WebSocket('ws://'+host+'/ws')
    clients.push(socket)
    socket.on('error',()=>failures++)
    await once(socket,'open',{signal:AbortSignal.timeout(30000)})
    socket.send(JSON.stringify({type:'auth',token}))
    const [raw]=await once(socket,'message',{signal:AbortSignal.timeout(30000)})
    const result=JSON.parse(String(raw))
    if(result.type!=='auth'||result.heroes.length!==5) throw Error('Falha de autenticação')
    if(i<offline){
      if(result.progress.seconds!==(i%2?b.offlineHours.vip:b.offlineHours.free)*3600) throw Error('Teto incorreto')
      reconnect.push(performance.now()-start)
    }
    let previous=0
    socket.on('message',data=>{
      if(JSON.parse(data.toString()).type!=='tick'){failures++;return}
      ticks[i]++
      const now=performance.now()
      if(previous) tickIntervals.push(now-previous)
      previous=now
    })
  }))
  const start=performance.now()
  for(let round=0;round<5;round++){
    await Promise.all(tokens.map(async(_,i)=>{
      const t=performance.now()
      await get(i,round%2?'economy':'state')
      times.push(performance.now()-t)
    }))
    await delay(1000)
  }
  const metrics=await get(0,'metrics')
  const report={users,heroes:users*5,elapsedMs:Math.round(performance.now()-start),failures,
    http:stats(times),offline:stats(reconnect),tickInterval:stats(tickIntervals),minTicks:Math.min(...ticks),metrics}
  console.log(report)
  writeFileSync('reports/load.json',JSON.stringify(report,null,2)+'\n')
  if(failures||report.minTicks<4||metrics.tickOverruns||metrics.errors||metrics.wsErrors||metrics.auctionErrors) process.exitCode=1
}finally{
  for(const socket of clients) socket.terminate()
  if(server.listening){
    const closed=once(server,'close')
    server.shutdown()
    await closed
  }
  db.close()
  rmSync(dir,{recursive:true})
}
