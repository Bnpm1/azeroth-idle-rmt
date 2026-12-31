export const credits=new Intl.NumberFormat('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2})
const compact=new Intl.NumberFormat('pt-BR',{notation:'compact',maximumSignificantDigits:3})
export function shortAmount(n:number,fraction=false){
  return Math.abs(n)>=(fraction?1000:100000)?compact.format(n):fraction?credits.format(n):Math.round(n).toLocaleString('pt-BR')
}
