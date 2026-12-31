import {expect,it} from 'vitest'
import {parsePrice,priceLabel} from '../client/marketPrice'
import {ledgerGroups} from '../client/ledgerGroups'
import {useRealm} from '../client/store'
import {b} from '../client/session'

it('converte reais em unidades inteiras de crédito e preserva ouro inteiro',()=>{
  for(const value of ['12,50','12.5','12,5'])expect(parsePrice(value,'credits')).toBe(1250)
  expect(parsePrice('0,01','credits')).toBe(1)
  expect(parsePrice('10000','gold')).toBe(10000)
  for(const invalid of ['1.000','1,000','1e3','1.2,0','-1','','0,009','+1','NaN']){
    for(const currency of ['credits','gold'])expect(parsePrice(invalid,currency)).toBeNaN()
  }
  expect(parsePrice('1,5','gold')).toBeNaN()
  for(const n of [1,...b.economy.heroCredits,1250,1999]){
    const label=priceLabel(n,'credits').replace(/^R\$\s+/,'')
    expect(parsePrice(label,'credits')).toBe(n)
  }
})
it('agrupa caçadas sem perder lançamentos nem misturar dias, moedas ou compras',()=>{
  const time=new Date(2026,1,8,12).getTime()
  const hunt={at:time,action:'hunt',delta:{gold:3}}
  const records=[hunt,hunt,{...hunt,action:'purchase',delta:{gold:-7}},hunt,
    {...hunt,delta:{gold:3,gems:1}},hunt,{...hunt,at:time-86400000}]
  const groups=ledgerGroups(records)
  expect(groups.flatMap(g=>g.entries)).toEqual(records)
  expect(groups.map(g=>g.total)).toEqual([6,-7,3,3,3,3])
  expect(ledgerGroups([])).toEqual([])
})
it('limita o atalho de sacrifício à visita ao Mercado iniciada pelo Templo',()=>{
  const realm=useRealm.getState()
  realm.findOfferings()
  expect(useRealm.getState()).toMatchObject({page:'Mercado',templeSearch:true})
  realm.go('Box',8)
  expect(useRealm.getState()).toMatchObject({page:'Box',templeSearch:false,focusId:8})
  realm.go('Combate')
})
