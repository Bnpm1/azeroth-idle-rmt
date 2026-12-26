import {create} from 'zustand'
import type {Page} from './Adventure'
export const useRealm=create<{page:Page,go:(page:Page)=>void}>(set=>({
  page:typeof location!=='undefined'&&new URLSearchParams(location.search).has('checkout')?'Carteira':'Combate',
  go:page=>set({page})
}))
