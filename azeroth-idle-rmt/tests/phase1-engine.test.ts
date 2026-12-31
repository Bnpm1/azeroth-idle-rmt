import {afterEach,beforeEach,expect,it,vi} from 'vitest'
import request from 'supertest'
import {once} from 'node:events'
import {WebSocket} from 'ws'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {api} from '../server/api'
import {openDB,type DB} from '../server/db'
import {play} from '../server/game'
import {randomUUID} from 'node:crypto'
let db:DB
beforeEach(()=>{
  db=openDB()
  db.prepare("INSERT INTO users(email,hash,last_ms) VALUES('test','test',?)").run(Date.now())
  db.exec('INSERT INTO wallets(user) VALUES(1)')
})
afterEach(()=>db.close())

it('persiste em WAL e desfaz toda a cobrança quando falha a auditoria',()=>{
  const dir=mkdtempSync(join(tmpdir(),'idle-'))
  const disk=openDB(join(dir,'game.sqlite'))
  try {
    expect(disk.pragma('journal_mode',{simple:true})).toBe('wal')
    expect(disk.pragma('foreign_keys',{simple:true})).toBe(1)
  } finally {disk.close();rmSync(dir,{recursive:true})}
  const before=play(db,1,{type:'state'}).state.potions
  db.exec(`UPDATE wallets SET gold=500;
    CREATE TRIGGER deny BEFORE INSERT ON transaction_logs BEGIN SELECT RAISE(ABORT,'denied'); END`)
  expect(()=>play(db,1,{type:'supply',kind:'potions',tier:0,quantity:3,key:randomUUID()})).toThrow('denied')
  const after=play(db,1,{type:'state'})
  expect(after.wallet.gold).toBe(500)
  expect(after.state.potions).toEqual(before)
})

it('autentica REST e WebSocket e envia tick real',async()=>{
  vi.restoreAllMocks()
  const server=api(db,'local-test-secret')
  server.listen(0,'127.0.0.1')
  await once(server,'listening')
  const address=server.address()
  if(!address||typeof address==='string') throw Error()
  const http=request(server)
  const socket=new WebSocket('ws://127.0.0.1:'+address.port+'/ws')
  try {
    await once(socket,'open')
    await http.get('/api/state').expect(401)
    await http.get('/api/discoveries').expect(401)
    const creds={email:'demo@example.org',password:'abcdefgh',role:'ADMIN'}
    const reg=await http.post('/api/register').send(creds).expect(200)
    expect(reg.body.wallet.gold).toBe(0)
    const login=await http.post('/api/login').send(creds).expect(200)
    const token=login.body.token
    await http.get('/api/discoveries?before=-1').set('Authorization','Bearer '+token).expect(400)
    await http.get('/api/discoveries').set('Authorization','Bearer '+token).expect(200,{entries:[],next:null})
    await http.post('/api/create').set('Authorization','Bearer '+token)
      .send({name:'Ari',race:0,class:0,spec:0,level:80}).expect(400)
    const next=async()=>JSON.parse(String((await once(socket,'message'))[0]))
    socket.send(JSON.stringify({type:'auth',token,timestamp:0}))
    expect((await next()).state.level).toBe(1)
    expect((await next()).type).toBe('tick')
  } finally {
    socket.terminate()
    server.shutdown()
  }
})
