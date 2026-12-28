import {b,roll,score,band} from '../server/combat'
const trials=100000
const counts=b.awakening.map(()=>({total:0,temple:0,aboveFive:0,astralAboveNine:0}))
let primordial=0
for(let i=0;i<trials;i++){
  const genes=roll(),value=score(genes),row=counts[genes.p-1]
  row.total++
  if(value>=b.temple.minScore)row.temple++
  if(value>5)row.aboveFive++
  if(score(genes,true)>9)row.astralAboveNine++
  if(band(genes.purity)===5)primordial++
}
console.table(counts.map((row,i)=>({p:i+1,...row})))
console.log({trials,primordial})
