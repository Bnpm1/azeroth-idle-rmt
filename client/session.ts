import {useRealm} from './store'
import {useEffect,useRef,useState} from 'react'
import type {play} from '../server/game'
import type {Item} from '../server/combat'
import catalog from '../shared/data/azeroth-catalog.json'
import balance from '../shared/data/balance-config.json'
export {catalog as c,balance as b}
export type Frame=ReturnType<typeof play>
export type Hero=Frame['heroes'][number]
export type Snapshot=Required<Frame>
export type Summary=Extract<Frame['progress'],{changes:unknown}>
export type Draft={name:string,race:number,class:number,spec:number}
export type Send=(type:string,body?:object)=>void
export const fmt=(n:number)=>Math.round(n).toLocaleString('pt-BR')
export const role=(key:string)=>key==='tank'?'Tanque':key==='healer'?'Cura':'DPS'
const storageKey='limiar.jwt'

export function useSession(){
  const [token,setToken]=useState(()=>localStorage.getItem(storageKey))
  const [game,setGame]=useState<Snapshot>()
  const [summary,setSummary]=useState<Summary>()
  const [busy,setBusy]=useState(false)
  const [online,setOnline]=useState(false)
  const [notice,setNotice]=useState('')
  const [selected,select]=useState(0)
  const [creating,setCreating]=useState(false)
  const [report,setReport]=useState('')
  const challenge=useRef('')
  const socket=useRef<WebSocket>()
  const queued=useRef<Draft>()
  const hero=game?.heroes.find(h=>h.id===selected)??game?.heroes[0]

  function logout(){
    useRealm.setState({hits:[],page:'Combate',replay:undefined})
    localStorage.removeItem(storageKey)
    queued.current=undefined
    setToken(null)
    setGame(undefined)
    setSummary(undefined)
    setBusy(false)
    setCreating(false)
    setOnline(false)
    setReport('')
    select(0)
  }
  function recap(p:Frame['progress']){
    if('changes' in p && p.changes.length && p.seconds>1) setSummary(p)
  }
  async function authenticate(type:'login'|'register',email:string,password:string,draft?:Draft){
    setBusy(true)
    try{
      const response=await fetch('/api/'+type,{method:'POST',headers:{'Content-Type':'application/json'},
        body:JSON.stringify({email,password})})
      if(!response.headers.get('content-type')?.includes('application/json')) throw Error('Servidor indisponível')
      const data=await response.json()
      if(!response.ok) throw Error(response.status===400?'Verifique o e-mail e a senha (8 a 72 bytes).':data.error)
      localStorage.setItem(storageKey,data.token)
      queued.current=draft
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
      let bag:Item[]=[]
      let committed:Item[]=[]
      let command=0
      let loading=false,dirty=false
      function reload(append=false){
        if(loading){dirty=true;return}
        loading=true
        bag=append?committed:[]
        post({type:'state',after:bag.at(-1)?.id??0})
      }
      ws.onmessage=event=>{
        if(stopped) return
        arm()
        const frame=JSON.parse(event.data) as Frame & {type:string,status?:number,error:string}
        const {type,result,progress}=frame
        if(type==='error'){
          setBusy(false)
          if(frame.status===401){
            logout()
            setNotice('Sessão expirada. Entre novamente.')
          }else{
            setNotice(frame.error)
            if(frame.status===409) reload()
          }
          return
        }
        if(progress&&'hits' in progress&&progress.hits.length)useRealm.getState().append(progress.hits)
        if(type==='auth'){
          setOnline(true)
          recap(progress)
          if(queued.current){
            setBusy(true)
            post({type:'create',...queued.current})
            queued.current=undefined
          }
        }
        if(frame.inventory){
          if(loading && frame.revision.command!==command) dirty=true
          command=frame.revision.command
          bag=bag.concat(frame.inventory)
          if(frame.inventory.length===100){
            loading=true
            const after=bag[bag.length-1].id
            window.setTimeout(()=>{
              if(!stopped&&ws.readyState===WebSocket.OPEN) post({type:'state',after})
            },40)
          }else{
            committed=bag
            loading=false
            if(dirty){dirty=false;queueMicrotask(reload)}
          }
        }
        const items=committed
        setGame(prev=>({...prev,...frame,inventory:items} as Snapshot))
        if(type==='tick'){
          if(!loading){
            if(command!==frame.revision.command) reload()
            else if(frame.revision.lastItem>(committed.at(-1)?.id??0)) reload(true)
          }
          if(progress.seconds>10) recap(progress)
        }else if(type!=='auth' && type!=='state'){
          setBusy(false)
          if(result && 'id' in result){
            select(result.id)
            setCreating(false)
          }
          if(result && 'win' in result){
            const verdict=result.win?'Vitória':result.reason==='enrage'?'Tempo esgotado':'Derrota'
            const title=verdict+' · '+result.second+' s'+('runs' in result?' · '+result.runs+' tentativa(s)':'')+(result.win?
              type==='boss'?' · Zona concluída':' · Recompensa na mochila':'')
            useRealm.setState({replay:{name:challenge.current,timeline:result.timeline,
              limit:type==='boss'?balance.zoneEnrage:balance.instanceEnrage,verdict:title}})
          }else if(result && 'plus' in result){
            setNotice((result.success?'Encantado':'Falha')+' · +'+result.plus+' · −'+fmt(result.cost??0)+' ouro')
          }else if(type==='disenchant') setNotice('Item desencantado')
          command=frame.revision.command
          reload()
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
    if(type==='boss'&&hero)challenge.current=catalog.zones[hero.state.zone].boss
    if(type==='instance'&&'instance' in body)challenge.current=catalog.instances[Number(body.instance)].boss
    socket.current.send(JSON.stringify({type,hero:hero?.id,...body}))
  }
  return {game,hero,select,creating,setCreating,summary,setSummary,online,token,busy,send,
    authenticate,logout,notice,setNotice,report,setReport}
}
export type Session=ReturnType<typeof useSession>
export type Live=Session & {game:Snapshot,hero:Hero}
