import {seed,isDemo} from './seed'
import {randomBytes} from 'node:crypto'
import {api} from './api'
import {openDB} from './db'

const secret=process.env.JWT_SECRET
const port=Number(process.env.PORT??3000)
if(!Number.isInteger(port)||port<1||port>65535) throw Error('PORT inválida')
if(process.env.NODE_ENV==='production'){
  if(!secret||Buffer.byteLength(secret)<32) throw Error('Defina JWT_SECRET com pelo menos 32 bytes')
  if(!process.env.PUBLIC_URL) throw Error('Defina PUBLIC_URL para validar a origem')
}
const tunnel=process.env.CLOUDFLARE_TUNNEL==='1'
if(tunnel&&!process.env.PUBLIC_URL?.startsWith('https://')) throw Error('O túnel exige PUBLIC_URL HTTPS')
const demo=!tunnel&&!process.env.PUBLIC_URL&&!process.env.MP_TOKEN&&!process.env.ASAAS_KEY&&
  !process.env.STRIPE_SECRET_KEY&&process.env.NODE_ENV!=='production'&&
  (process.env.DEMO==='1'||(!process.env.DB_PATH&&process.env.DEMO!=='0'))
const db=openDB(process.env.DB_PATH??(demo?'demo.sqlite':'game.sqlite'))
if(demo){
  process.env.NODE_ENV='development'
  seed(db)
}else if(isDemo(db))throw Error('Banco de demonstração proibido fora do modo demo')
const server=api(db,secret||randomBytes(32).toString('hex'))
server.listen(port,tunnel?'127.0.0.1':process.env.HOST,()=>console.log(JSON.stringify({event:'ready',port})))
let closing=false
function shutdown(){
  if(closing) return
  closing=true
  server.shutdown()
}
process.once('SIGTERM',shutdown)
process.once('SIGINT',shutdown)
process.once('beforeExit',()=>db.close())
