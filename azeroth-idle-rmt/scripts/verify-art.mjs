import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'

const entries=readFileSync('art-source/ORIGINALS.sha256','utf8').trim().split('\n')
if(entries.length!==146)throw Error('Manifesto de arte incompleto')
for(const entry of entries){
  const [expected,path]=entry.split('  ')
  const hash=createHash('sha256').update(readFileSync(path)).digest('hex')
  if(hash!==expected)throw Error('Arte original modificada em '+path)
}
console.log(entries.length+' arquivos conferidos contra a revisão 8df8826.')
