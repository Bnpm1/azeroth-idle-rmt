// Register whole cels against the body and planted feet. No sprite resampling.
// Run from the project root after replacing any 112 px XPM source.
import fs from 'node:fs'
const heroes=JSON.parse(fs.readFileSync('shared/data/azeroth-catalog.json','utf8')).heroes
const chains=[[0,1,2,3],[0,4,5,6,7,8,9,10,11,12,13,14,15,0],[0,16,17,18,19,22,23],[0,20,21]]
const choices=[0,-2,2,-4,4,-6,6]
const results={}
let before=0,after=0
function read(sprite,i){
  const file='art/cels/'+sprite+'/'+String(i).padStart(2,'0')+'.xpm'
  const pixels=fs.readFileSync(file,'utf8').split('\n').slice(32,144).map(line=>line.slice(1,113))
  if(pixels.length!==112||pixels.some(line=>line.length!==112))throw Error(file)
  return pixels
}
// Ignore outstretched weapons when matching the torso. Give extra weight to
// the last rows so a change of guard doesn't drag the planted foot sideways.
function difference(a,b,dx){
  let cost=0
  for(let y=12;y<=103;y++){
    const weight=y>=94?3:1
    for(let x=12;x<100;x++){
      const p=a[y][x],q=b[y][x-dx]
      if(p!==q)cost+=weight*(p==='.'||q==='.'?4:1)
    }
  }
  return cost
}
for(const {id,sprite} of heroes.filter(h=>h.sprite)){
  const cels=Array.from({length:24},(_,i)=>read(sprite,i))
  const x=Array(24).fill(0),dist=[]
  for(const chain of chains){
    let states=[{cost:0,steps:[0]}]
    for(let i=1;i<chain.length;i++){
      const frame=chain[i],prev=chain[i-1],costs=new Map()
      // Keep the resting pose and the server's impact frame fixed.
      states=(frame===0||frame===12?[0]:choices).map(dx=>{
        let best=Infinity,steps
        for(const state of states){
          const delta=dx-state.steps.at(-1)
          if(Math.abs(delta)>6)continue
          if(!costs.has(delta))costs.set(delta,difference(cels[prev],cels[frame],delta))
          const cost=state.cost+costs.get(delta)+14*dx*dx+12*delta*delta
          if(cost<best){best=cost;steps=[...state.steps,dx]}
        }
        return {cost:best,steps}
      })
    }
    const best=states.reduce((a,b)=>a.cost<=b.cost?a:b)
    chain.forEach((f,i)=>{x[f]=best.steps[i]})
    for(let i=1;i<chain.length;i++){
      const a=chain[i-1],b=chain[i]
      before+=difference(cels[a],cels[b],0)
      const d=difference(cels[a],cels[b],x[b]-x[a])
      after+=d
      if(a>=4&&a<=11)dist.push(d)
    }
  }
  // Give larger changes more exposure, while retaining the gesture's rhythm.
  const mean=dist.reduce((a,b)=>a+b)/dist.length
  const beats=dist.map(d=>Math.round(100*Math.max(.8,Math.min(1.2,1+.3*(d/mean-1)))))
  results[id]={x,beats}
}
const path='client/render/registration.json'
const output='{\n'+Object.entries(results).map(([id,v])=>'  "'+id+'": '+JSON.stringify(v)).join(',\n')+'\n}\n'
if(process.argv.includes('--check')){
  if(fs.readFileSync(path,'utf8')!==output)throw Error('Atualize '+path+' com node scripts/register-cels.mjs')
}else fs.writeFileSync(path,output)
console.log(Object.keys(results).length,'atores',before,after,Object.values(results).filter(t=>!t.x.some(Boolean)).length,'sem deslocamento')
