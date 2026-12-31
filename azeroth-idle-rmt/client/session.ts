import {Feed} from './render/feed'
import {useRealm} from './store'
import {useEffect,useRef,useState} from 'react'
import type {play} from '../server/game'
import catalog from '../shared/data/azeroth-catalog.json'
import balance from '../shared/data/balance-config.json'
export {catalog as c,balance as b}
export type Frame=ReturnType<typeof play>
export type Hero=Frame['heroes'][number]
export type Snapshot=Required<Frame>
export type Summary=Frame['progress']
export type Send=(type:string,body?:object)=>void
export const fmt=(n:number)=>Math.round(n).toLocaleString('pt-BR')
const storageKey='limiar.jwt'

export function useSession(){
  const [token,setToken]=useState(()=>localStorage.getItem(storageKey))
  const [game,setGame]=useState<Snapshot>()
  const [summary,setSummary]=useState<Summary>()
  const [busy,setBusy]=useState(false)
  const [online,setOnline]=useState(false)
  const [notice,setNotice]=useState('')
  const [selected,select]=useState(0)
  const [feed]=useState(()=>new Feed())
  const socket=useRef<WebSocket>()
  const hero=game?.heroes.find(h=>h.id===selected&&h.position!==null)??game?.heroes[0]

  function logout(){
    feed.reset()
    useRealm.getState().go('Combate')
    localStorage.removeItem(storageKey)
    setToken(null)
    setGame(undefined)
    setSummary(undefined)
    setBusy(false)
    setOnline(false)
    select(0)
  }
  function recap(p:Frame['progress']){
    if(p.seconds>1) setSummary(p)
  }
  async function authenticate(type:'login'|'register',email:string,password:string){
    setBusy(true)
    try{
      const response=await fetch('/api/'+type,{method:'POST',headers:{'Content-Type':'application/json'},
        body:JSON.stringify({email,password})})
      if(!response.headers.get('content-type')?.includes('application/json')) throw Error('Servidor indisponível')
      const data=await response.json()
      if(!response.ok) throw Error(response.status===400?'Verifique o e-mail e a senha (8 a 72 bytes).':data.error)
      localStorage.setItem(storageKey,data.token)
      recap(data.progress)
      setNotice('')
      setToken(data.token)
    }catch(e){
      setNotice(e instanceof TypeError?'Falha de conexão':(e as Error).message)
    }finally{setBusy(false)}
  }
  useEffect(()=>{
    if(!notice) return
    const timer=setTimeout(()=>setNotice(''),4800)
    return ()=>clearTimeout(timer)
  },[notice])

  useEffect(()=>{
    if(!token) return
    let stopped=false, retry:number, watchdog:number
    function connect(){
      const ws=new WebSocket((location.protocol==='https:'?'wss://':'ws://')+location.host+'/ws')
      socket.current=ws
      const post=(payload:object)=>ws.send(JSON.stringify(payload))
      const arm=()=>{
        clearTimeout(watchdog)
        watchdog=window.setTimeout(()=>ws.close(),15000)
      }
      arm()
      ws.onopen=()=>post({type:'auth',token})
      let revision=-1
      let level=0
      ws.onmessage=event=>{
        if(stopped) return
        arm()
        const frame=JSON.parse(event.data) as Frame & {type:string,status?:number,error:string}
        const {type,progress}=frame
        if(type==='error'){
          setBusy(false)
          if(frame.status===401){
            logout()
            setNotice('Sessão expirada. Entre novamente.')
          }else{
            setNotice(frame.error)
            if(frame.status===409) post({type:'state'})
          }
          return
        }
        if(type==='auth')setOnline(true)
        if(type==='auth'||document.hidden||progress.seconds>1||feed.latest&&feed.latest.beat.zone!==frame.state.zone)feed.reset()
        if(type!=='auth'&&!document.hidden&&progress.beat?.zone===frame.state.zone)feed.add(progress,performance.now())
        if(type!=='tick')setBusy(false)
        if(type==='auth'||progress.seconds>10)recap(progress)
        if(type==='tick'){
          if(frame.revision!==revision||frame.state.level!==level)post({type:'state'})
          else setGame(previous=>previous&&({...frame,heroes:[...frame.heroes,...previous.heroes.filter(h=>h.position===null)]}))
        }else{
          revision=frame.revision
          level=frame.state.level
          setGame(frame)
        }
      }
      ws.onclose=()=>{
        if(stopped) return
        clearTimeout(watchdog)
        setBusy(false)
        setOnline(false)
        retry=window.setTimeout(connect,2500)
      }
    }
    connect()
    return ()=>{
      stopped=true
      clearTimeout(watchdog)
      clearTimeout(retry)
      socket.current?.close()
    }
  },[token])

  const send:Send=(type,body={})=>{
    if(!online||socket.current?.readyState!==WebSocket.OPEN) return setNotice('Aguarde a reconexão')
    if(busy) return
    setBusy(true)
    socket.current.send(JSON.stringify({type,...body}))
  }
  return {game,hero,feed,select,summary,setSummary,online,token,busy,send,
    authenticate,logout,notice,setNotice}
}
export type Session=ReturnType<typeof useSession>
export type Live=Session & {game:Snapshot,hero:Hero}
