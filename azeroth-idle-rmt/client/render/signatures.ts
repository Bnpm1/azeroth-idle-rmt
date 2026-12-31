import {celOffset} from './atlas'
import {offhand,sockets} from './presence'
import {emblems} from './emblems'
import catalog from '../../shared/data/azeroth-catalog.json'
import type {Surface} from './core'

const schools:Record<number,string>={
  40:'steel',42:'steel',46:'brew',50:'holy',51:'holy',54:'holy',55:'frost',57:'storm',
  61:'storm',62:'fire',64:'shadow',65:'moon',68:'arrow',69:'holy',71:'storm',73:'holy',
  74:'arrow',75:'holy',76:'moon',77:'ice',78:'arcane',79:'leaf',80:'frost',81:'ice',
  82:'fire',83:'fel',84:'fire',85:'glaives',86:'fel',87:'arcane',88:'fire',89:'fire',90:'shadow',91:'leaf'
}
export function spellColor(id:number,astral:boolean){
  return astral?(catalog.heroes[id]?.shinyPalette[1]??'#8afafa'):emblems[id+1].ink
}
export function signature(s:Surface,id:number,astral:boolean,x:number,y:number,u:number,v:number,t:number,second?:{x:number,y:number}){
  if(t<0||t>=1||s.mode==='Reduzido')return
  const school=schools[id]??'steel'
  const color=spellColor(id,astral)
  const {ctx}=s,dir=u>x?1:-1
  function dot(a:number,b:number,n=1,c=color){
    ctx.fillStyle=c;ctx.fillRect(Math.round(a),Math.round(b),n,n)
  }
  const px=x+(u-x)*t,py=y+(v-y)*t-9*Math.sin(t*Math.PI)
  if(second){
    // Each stroke starts at its own blade. Both converge on the same beat.
    const arc=id===85?16:id===43?11:id===42?6:9
    for(const side of [-1,1]){
      const sx=x+(side===1?second.x:0),sy=y+(side===1?second.y:0)
      for(let j=0;j<=10;j++){
        const f=Math.max(0,t-j*.009)
        const curve=Math.sin(Math.PI*f)
        const a=sx+(u-sx)*f,b=sy+(v-sy)*f+(side*arc-5)*curve
        const spin=id===85||id===67?side*(j-5)*curve:0
        dot(a+spin*Math.cos(t*9),b+spin*Math.sin(t*9),j<4?2:1,j<2?'#fff6da':color)
        if(f===0)break
      }
    }
    return
  }
  // Character-specific flight paths share the same point and instant of impact.
  // Hammer in flight, revolving around the centre of its head.
  if(id===57){
    const angle=dir*t*Math.PI*3
    const dx=Math.sin(angle),dy=Math.cos(angle)
    for(let i=0;i<13;i++)dot(px+dx*i,py+dy*i,2,'#e1a154')
    for(let i=-6;i<=6;i++)for(let j=-3;j<=2;j+=2)
      dot(px+dy*i+dx*j,py-dx*i+dy*j,2,Math.abs(i)>4?'#fff4be':color)
    return
  }
  if(id===42||id===40||id===72){
    const spread=Math.sin(Math.PI*t)
    for(const side of [-1,1])for(let i=0;i<14;i++){
      const lift=id===42?i*.7:id===40?12-i*.5:5+i*.45
      dot(px-dir*i,py+side*lift*spread,2,i<4?'#fff8d0':color)
    }
    return
  }
  if(id===62){
    for(let k=0;k<3;k++){
      const angle=t*6+k*Math.PI*2/3
      const r=12*Math.sin(t*Math.PI)
      const a=px+r*Math.cos(angle),b=py+r*Math.sin(angle)
      for(let j=8;j>=0;j--)dot(a-j*dir,b-j*.6+Math.sin(j+t*9),j<3?3:1,j<2?'#fff297':color)
    }
    return
  }
  if(id===75||id===50||id===73){
    const r=Math.round(4+6*Math.sin(t*Math.PI))
    for(let j=-r;j<=r;j++){
      dot(px,py+j,2,'#fffbd3')
      dot(px+j*.7,py-2,2)
      if(id===73)dot(px+j,py+Math.abs(j)*.65,1)
      if(id===50)dot(px+j,py-r+Math.abs(j)*.3)
    }
    return
  }
  if(id===79||id===91){
    for(let i=0;i<22;i++){
      const sway=Math.sin(i*.34+t*7)*5
      dot(px-dir*i,py+sway,2)
      if(i%6===0)for(let j=1;j<6;j++)dot(px-dir*(i+j),py+sway+(i%12?j:-j),2,'#d4ff87')
    }
    return
  }
  if(id===77){
    for(let i=-1;i<=1;i++){
      const cy=py+i*14*Math.sin(t*Math.PI)
      for(let j=-6;j<=6;j++){
        const r=Math.floor((6-Math.abs(j))*.45)
        dot(px+j,cy-r,1+r)
        dot(px+j,cy+r,1,'#ecffff')
      }
    }
    return
  }
  if(id===85){
    for(const side of [-1,1]){
      const cy=py+side*16*Math.sin(t*Math.PI)
      for(let j=-10;j<=10;j++){
        const a=side*(j*.15+t*8)
        dot(px+j*Math.cos(a),cy+j*Math.sin(a),2)
        if(j%3===0)dot(px+j*Math.cos(a),cy+j*Math.sin(a),1,'#faffdb')
      }
    }
    return
  }
  if(id===46){
    for(let i=0;i<12;i++){
      const a=i*2.4+t*4
      dot(px-dir*i,py+Math.sin(a)*(2+i*.4),i%4?1:3,i%4?color:'#fff1ce')
    }
    return
  }
  if(id===74){
    for(let i=0;i<22;i++)for(const side of [-1,1]){
      const offset=side*i*.34*Math.sin(i*.18+t*5)
      dot(px-dir*i,py+offset,i<6?2:1,i<5?"#f1d9ff":color)
    }
    return
  }
  if(id===68){
    for(let j=0;j<18;j++){
      dot(px-dir*j,py,1,j<5?'#fff2d9':color)
      if(j<5||j>13)for(const side of [-1,1])dot(px-dir*j,py+side*(j<5?j:j-13))
    }
    return
  }
  if(id===80){
    for(let j=0;j<7;j++){
      const trail=Math.max(0,t-j*.072)
      const cx=x+(u-x)*trail
      const cy=y+(v-y)*trail+15*Math.sin(trail*Math.PI)
      const height=Math.round((1-j/8)*19)
      for(let k=0;k<height;k+=2){
        const edge=cx+dir*k*.42
        dot(edge,cy-k,2)
        dot(edge-dir*2,cy-k,1,'#d2ffff')
      }
    }
    return
  }
  if(school==='storm'){
    const n=Math.round(Math.abs(u-x)*t)
    for(let i=0;i<n;i++){
      const j=i/Math.abs(u-x)
      const z=y+j*(v-y)+Math.sin(j*37)*4+Math.cos(j*73)*2
      dot(x+i*dir,z,2);dot(x+i*dir,z,1,'white')
      if(id===71&&i%31===15)for(let j=1;j<=10;j++)dot(x+(i-j)*dir,z+(i%2?1:-1)*(j+Math.sin(j)*2))
    }
    return
  }
  for(let i=0;i<16;i++){
    const a=t*5+i*.42
    if(school==='moon'||school==='frost'){
      for(const sign of [-1,1])dot(px+sign*Math.sin(a*.38)*8,py+sign*Math.cos(a*.38)*11,2)
    }else if(school==='arcane'||school==='shadow'){
      dot(px+Math.cos(a)*6,py+Math.sin(a)*6)
      dot(px-dir*i,py-Math.sin(i)*3,1)
    }else if(school==='fire'||school==='fel'||school==='leaf'){
      dot(px-dir*i,py+Math.sin(a*3)*4-i*.3,i<6?4:2)
    }else{
      dot(px-dir*i,py,2)
      if(school==='ice'||school==='holy')dot(px,py+i-8)
    }
  }
  dot(px-1,py-1,3,'#fff7ce')
}

// Midpoint offsets in source pixels for the arcs ending on cels 09–12.
// Keep the tips pinned at both ends, even in the mirrored guide.
const swings:Partial<Record<number,[number,number][]>>={
  51:[[-3,0],[0,-7],[7,-3],[6,1]],
  56:[[1,-1],[1,-1],[1,0],[0,0]],
  69:[[-2,0],[0,-8],[8,-4],[6,2]],
  80:[[0,-1],[1,-2],[6,-4],[5,-1]],
  57:[[0,0],[0,-5],[8,-2],[2,1]],
  70:[[-2,-9],[3,-6],[5,0],[4,2]],
  71:[[-1,-4],[1,-5],[6,-2],[3,0]],
  75:[[-2,-6],[2,-4],[5,-1],[3,1]]
}
// Uther still casts his spell, but the new hammer poses also need a trail.
export const hasSwing=(id:number,casting:boolean,classic=false)=>!casting||(!classic&&!!swings[id])

// A fast stroke and a slower fading edge follow the weapon on release.
// All samples are anchored to the actor, independent of simulation speed.
export function followThrough(s:Surface,id:number,astral:boolean,x:number,y:number,phase:number,dir:1|-1,scale=1,frame?:number){
  if(phase<.64||phase>=1.36||s.mode==='Reduzido'||s.mode==='Econômico')return
  const {ctx}=s
  const color=spellColor(id,astral)
  const progress=(phase-.64)/.72
  const track=sockets[id]
  if(track&&frame!==undefined){
    // Trace the last two segments in sprite space, ending at the visible tip.
    if(!track[frame]||frame<6)return
    ctx.save()
    const pair=offhand[id]
    for(let hand=pair?1:0;hand>=0;hand--){
      const points=hand&&pair?pair:track
      for(let k=frame-1;k<=frame;k++){
        const [x0,ay]=points[k-1], [x1,by]=points[k]
        const ax=x0+celOffset(id,k-1),bx=x1+celOffset(id,k)
        const bend=swings[id]?.[k-9]
        const steps=Math.max(1,Math.ceil((Math.hypot(bx-ax,by-ay)+(bend?2*Math.hypot(...bend):0))/2))
        for(let i=1;i<=steps;i++){
          const u=i/steps,curve=4*u*(1-u)
          const px=x+dir*Math.round((ax+(bx-ax)*u+curve*(bend?.[0]??0)-56)*scale/2)
          const py=y+Math.round((ay+(by-ay)*u+curve*(bend?.[1]??0)-58)*scale/2)
          ctx.globalAlpha=(hand?.72:1)*(1-progress)*(k===frame?.4+.6*u:.4*u)
          ctx.fillStyle=i===steps&&k===frame?'#fff9d6':color
          ctx.fillRect(px,py,scale,scale)
        }
      }
    }
    ctx.restore()
    return
  }
  const head=Math.min(1,progress*1.8)
  const tail=Math.max(0,progress*1.8-.8)
  const school=schools[id]??'steel'
  const paired=school==='glaives'
  ctx.save()
  for(let side=1;side>=(paired?-1:1);side-=2){
    for(let j=Math.floor(tail*40);j<=Math.floor(head*40);j++){
      const f=j/40
      const angle=(f-.56)*2.3*side
      const reach=school==='arrow'?10:paired?18:21
      const dx=school==='arrow'?19+f*10:Math.cos(angle)*reach+5
      const dy=school==='arrow'?-3+f*3:Math.sin(angle)*reach
      const px=Math.round(x+dir*dx*scale),py=Math.round(y+dy*scale)
      ctx.globalAlpha=Math.min(1,(f-tail+.05)*2)*(1-progress*.7)
      ctx.fillStyle=color
      ctx.fillRect(px,py,2*scale,2*scale)
      if(j%2===0){
        ctx.fillStyle='#fff9d6'
        ctx.fillRect(px,py,scale,scale)
      }
    }
  }
  ctx.restore()
}
