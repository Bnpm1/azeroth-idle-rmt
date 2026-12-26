import {burned,type Spending,type simulate} from './population'
export type Metrics=ReturnType<typeof simulate>['metrics']
export const targets:Record<keyof Metrics,[string,number,number]>={
  ten:['1–10 (min ativos)',35,60],free:['F2P 1–60 (dias)',10,14],vip:['VIP 1–60 (dias)',6,8],
  lateFree:['F2P 60–80 (dias)',12,18],lateVip:['VIP 60–80 (dias)',12,18],lateWhale:['Whale 60–80 (dias)',12,18],
  late:['60–80 (dias)',12,18],ttk:['TTK (s)',3,6],
  zoneLow:['Zona abaixo',0,.1],zoneHigh:['Zona equipado',.85,1],
  raidLow:['Raid abaixo',0,.1],raidHigh:['Raid equipado',.85,1],
  gold:['Emissão / queima D15–30',1.03,1.18],base:['Chance base',.00008,.0002],
  fraction:['Ganhadores BoE',.02,.1],complete:['Nível 80',300,300]
}
export function meetsGameplayTargets(m:Metrics){
  return (Object.keys(targets) as (keyof Metrics)[]).every(k=>{
    if(k==='gold')return true
    const [,lo,hi]=targets[k]
    return (k.endsWith('High')?m[k]>lo:m[k]>=lo)&&(k.endsWith('Low')?m[k]<hi:m[k]<=hi)
  })
}

export function accepted(m:Metrics){
  return meetsGameplayTargets(m)&&m.gold>=targets.gold[1]&&m.gold<=targets.gold[2]
}
export const burnRange=[.25,.40] as const
export function balanced(costs:Spending){
  const total=burned(costs)
  return [costs.repair,costs.upgrade,costs.craft].every(amount=>
    amount>=total*burnRange[0]&&amount<=total*burnRange[1]&&total>0)
}
