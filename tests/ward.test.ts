import {expect,it} from 'vitest'
import {recordHuntGold,wardQuote} from '../shared/ward'

const day=86400000
it.each([[0,12000],[2200000,12000],[2200012,12000],[2200013,12001],[2700000,52000],[3325000,102000],[8000000,102000]])(
  'cobra a Égide sobre %i de ouro bruto de caça do dia UTC anterior', (earned,fee)=>{
    expect(wardQuote({day:0,current:earned,previous:0},day)).toEqual({earned,fee})
  }
)

it('atribui os abates ao dia correto, mesmo em acertos que cruzam meia-noite ou pulam dias',()=>{
  const income={day:-1,current:0,previous:0}
  recordHuntGold(income,day-2000,2000000)
  recordHuntGold(income,day-1000,700000)
  expect(wardQuote(income,day-1).fee).toBe(12000)
  expect(wardQuote(income,day).fee).toBe(52000)
  recordHuntGold(income,day,4000000)
  expect(wardQuote(income,day+1)).toEqual({earned:2700000,fee:52000})
  expect(wardQuote(income,2*day).fee).toBe(102000)
  expect(wardQuote(income,3*day).earned).toBe(0)
  recordHuntGold(income,3*day,100)
  expect(wardQuote(income,3*day)).toEqual({earned:0,fee:12000})
})
