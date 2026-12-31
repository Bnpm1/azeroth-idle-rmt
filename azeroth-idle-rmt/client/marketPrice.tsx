import {b,fmt} from './session'

const policy=b.economy
export const brl=(cents:number)=>(cents/100).toLocaleString('pt-BR',{style:'currency',currency:'BRL'})
export const priceLabel=(n:number,unit:string)=>unit==='gold'?fmt(n)+' ouro':brl(n*policy.centsPerCredit/policy.unitsPerCredit)

// Accept decimal reais, never ambiguous thousands separators or rounded bids.
export function parsePrice(value:string,unit:string){
  if(unit==='gold')return /^\d+$/.test(value)?Number(value):NaN
  if(!/^\d+([,.]\d{1,2})?$/.test(value))return NaN
  const [whole,fraction='']=value.split(/[.,]/)
  const cents=Number(whole)*100+Number(fraction.padEnd(2,'0'))
  const units=cents*policy.unitsPerCredit/policy.centsPerCredit
  return Number.isSafeInteger(units)?units:NaN
}
export function PriceInput({name,unit,min,max,initial,label,optional=false}:{
  name:string,unit:string,min:number,max:number,initial?:number,label:string,optional?:boolean
}){
  const gold=unit==='gold'
  const start=initial===undefined?'':gold?String(initial):(initial*policy.centsPerCredit/policy.unitsPerCredit/100).toFixed(2).replace('.',',')
  return <input name={name} required={!optional} aria-label={label} inputMode={gold?'numeric':'decimal'}
    type="text" maxLength={12} placeholder={gold?'Ouro':'0,00'} defaultValue={start}
    onInput={e=>{
      const field=e.currentTarget
      const n=parsePrice(field.value,unit)
      field.setCustomValidity(!field.value||n>=min&&n<=max?'':'Use '+priceLabel(min,unit)+' a '+priceLabel(max,unit)+(gold?' em números inteiros.':' (ex. 12,50).'))
    }}/>
}
