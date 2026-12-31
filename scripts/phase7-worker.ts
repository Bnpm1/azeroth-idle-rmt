import {b,refreshCurves} from '../server/combat'
import {cohort,distribution} from './phase7'
import {readFileSync} from 'node:fs'

Object.assign(b,JSON.parse(readFileSync(0,'utf8')))
refreshCurves()
const [start,stride,count]=process.argv.slice(2).map(Number)
const counts=distribution()
const rows=[]
for(let i=start;i<count;i+=stride){
  rows.push(...cohort(i,30,counts))
  console.error("Grupo "+(i+1)+" concluído")
}
console.log(JSON.stringify({rows,counts}))
