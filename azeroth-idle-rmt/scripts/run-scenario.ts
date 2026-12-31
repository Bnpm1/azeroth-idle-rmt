import {execFile} from 'node:child_process'
import {promisify} from 'node:util'
import {availableParallelism} from 'node:os'
import {fileURLToPath} from 'node:url'
import {type Result,type Prices} from './population'
import cfg from './phase5-scenario.json'
export async function run(prices:Prices,seed=cfg.seed,disableTemple=false){
  const stride=Math.min(4,availableParallelism())
  const path=fileURLToPath(new URL('simulate-worker.ts',import.meta.url))
  const results=await Promise.all(Array.from({length:stride},async(_,start)=>{
    const {stdout}=await promisify(execFile)(process.execPath,['--import','tsx',path,JSON.stringify({start,stride,prices,seed,disableTemple})],{maxBuffer:16*1024*1024})
    return stdout.trim().split('\n').map((line,i)=>({index:start+i*stride,players:JSON.parse(line) as Result[]}))
  }))
  return results.flat().sort((a,b)=>a.index-b.index).flatMap(row=>row.players)
}
