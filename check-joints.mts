import {articulate,joints} from './azeroth-idle-rmt/scripts/joints'
import {readFile,writeFile} from 'node:fs/promises'
for(const id of Object.keys(joints))await writeFile('/tmp/'+id+'.webp',await articulate(await readFile('dist/gallery/'+id+'-96.webp'),+id,false))
