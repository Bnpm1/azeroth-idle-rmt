import {create} from 'zustand'
import type {Page} from './Adventure'
import type {Summary} from './session'

type Realm={
  page:Page
  hits:Summary['hits']
  replay?:{name:string,timeline:number[],limit:number,verdict:string}
  go:(page:Page)=>void
  append:(hits:Summary['hits'])=>void
}
export const useRealm=create<Realm>(set=>({
  page:typeof location!=='undefined'&&new URLSearchParams(location.search).has('checkout')?'Carteira':'Combate',
  hits:[],
  go:page=>set({page}),
  append:hits=>set(state=>({hits:[...state.hits,...hits].slice(-240)}))
}))
