import {directions} from './directions.mjs'
// Regenerate the portrait-derived walking sheets with ImageMagick 6.
// No external downloads. Only the project's original art and matching masks.
import {execFileSync} from 'node:child_process'
import {readFileSync,mkdirSync} from 'node:fs'
import {createHash} from 'node:crypto'
const {heroes}=JSON.parse(readFileSync('shared/data/azeroth-catalog.json'))
const dir='public/sprites/pixel'
mkdirSync(dir,{recursive:true})
const convert=(args,input)=>execFileSync('convert',args,{input,maxBuffer:32000000})
const clamp=v=>Math.min(255,Math.max(0,Math.round(v)))
const size=64
function reduce(sprite){
  const file='public/sprites/'+sprite+'.png'
  const key=createHash('sha256').update(readFileSync(file)).digest('hex').slice(0,16)
  const mask='scripts/hero-masks/'+sprite+'-'+key+'.png'
  // Trim at the mask boundary. Select a small, shared palette BEFORE animation.
  const raw=convert([file,mask,'-alpha','off','-compose','CopyOpacity','-composite','-compose','Over',
    '-trim','+repage','-filter','Box','-resize','56x56','-gravity','south',
    '-background','none','-extent','60x58','-gravity','center','-extent','64x64',
    '-channel','A','-threshold','41%','+channel','-depth','8','rgba:-'])
  for(let i=0;i<raw.length;i+=4){
    const luma=.3*raw[i]+.59*raw[i+1]+.11*raw[i+2]
    const tone=Math.round(Math.pow(luma/255,.8)*9)*28
    for(let j=0;j<3;j++)raw[i+j]=clamp(tone+(raw[i+j]-luma)*1.45+[1,2,8][j])
  }
  return convert(['-size','64x64','-depth','8','rgba:-','+dither','-colors','22','-depth','8','rgba:-'],raw)
}
function animate(source,{pixelArt:{body},id}){
  const sheet=Buffer.alloc(size*size*4*4)
  const floating=['lich','fire','maw','dragon','serpent'].includes(body)
  const legs=!floating&&!['robe','beetle'].includes(body)&&![62,65,86,87].includes(id)
  const stride=[0,1,0,-1]
  for(let frame=0;frame<4;frame++){
    const d=stride[frame],bob=frame===2?1:0
    const silhouette=new Uint32Array(size*size)
    for(let y=0;y<size;y++)for(let x=0;x<size;x++){
      const side=x<32?-1:1
      const foot=legs?Math.max(0,(y-41)/20):0
      const arm=Math.min(1,Math.max(0,(Math.abs(x-32)-7)/5))*Math.max(0,1-Math.abs(y-32)/17)
      const sway=floating?Math.sin(y/9)*1.7:arm-foot*2
      const u=x-Math.round(d*sway),v=y+bob+Math.round(d*side*(arm*1.8+foot*2))
      if(u<0||u>=64||v<0||v>=64)continue
      const p=source.readUInt32BE((v*64+u)*4)
      if((p&255)>127)silhouette[y*64+x]=p|255
    }
    silhouette.forEach((rgb,i)=>{
      const x=i%64,y=i>>6
      if(!rgb&&(silhouette[i-64]||silhouette[i+64]||(x&&silhouette[i-1])||(x<63&&silhouette[i+1])))rgb=0x100f20ff
      if(rgb)sheet.writeUInt32BE(rgb,4*(y*256+frame*64+x))
    })
  }
  return sheet
}
for(const h of heroes.filter(h=>h.sprite)){
  const sheet=animate(reduce(h.sprite),h)
  convert(["-size","256x320","-depth","8","rgba:-","-strip","PNG32:public/sprites/heroes/"+h.id+".png"],directions(sheet,h))
  convert(['-size','256x64','-depth','8','rgba:-','-strip','PNG32:'+dir+'/'+h.id+'.png'],sheet)
}
