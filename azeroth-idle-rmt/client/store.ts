import {create} from 'zustand'
import type {Page} from './Adventure'
export const useRealm=create<{page:Page,templeSearch?:boolean,findOfferings:()=>void,focusId?:number,mapTarget?:{zone:number,species:number},preview:(zone:number,species:number)=>void,go:(page:Page,focusId?:number)=>void}>(set=>({
  page:typeof location!=='undefined'&&new URLSearchParams(location.search).has('checkout')?'Carteira':'Combate',
  findOfferings:()=>set({page:'Mercado',templeSearch:true,focusId:undefined,mapTarget:undefined}),
  preview:(zone,species)=>set({page:'Mapas',mapTarget:{zone,species},focusId:undefined}),
  go:(page,focusId)=>set({page,focusId,mapTarget:undefined,templeSearch:false})
}))
