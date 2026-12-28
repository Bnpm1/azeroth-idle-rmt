import {c} from '../../../../session'

export const unit=64
// Material slots 2–6 use the five catalogue shades. Slots 7+ are fixed materials.
export function cel(id:number,frame:number){
  const {body,head,gear}=(c.heroes[id]??c.heroes[0]).pixelArt
  const ink=1,cloth=2,trim=3,shade=4,edge=5,shine=6,skin=7,ivory=8,ember=9,
    moss=10,sky=11,leather=12,steel=13,metal=14,hide=15,wood=16,coal=17
  const grid=new Uint8Array(unit*unit)
  const gait=[0,1,0,-1][frame%4],bob=frame===2?1:0
  const sides=[-1,1]
  function dot(k:number,x:number,y:number){
    x=Math.round(x);y=Math.round(y)
    if(x>=0&&y>=0&&x<unit&&y<unit)grid[y*unit+x]=k
  }
  function oval(k:number,x:number,y:number,w:number,h=w){
    for(let i=-h;i<=h;i++){
      const span=Math.round(w*Math.sqrt(1-(i/(h+.2))**2))
      for(let j=-span;j<=span;j++)dot(k,x+j,y+i)
    }
  }
  function stroke(k:number,r:number,...p:number[]){
    for(let i=2;i<p.length;i+=2){
      const x=p[i-2],y=p[i-1],dx=p[i]-x,dy=p[i+1]-y,n=Math.max(1,Math.abs(dx),Math.abs(dy))
      for(let a=0;a<=n;a++)oval(k,x+a*dx/n,y+a*dy/n,r)
    }
  }
  function poly(k:number,...p:number[]){
    for(let y=0;y<64;y++){
      const xx:number[]=[]
      for(let i=0,j=p.length-2;i<p.length;j=i,i+=2){
        const a=p[i+1],b=p[j+1]
        if((y>=a)!==(y>=b))xx.push(p[i]+(y-a)*(p[j]-p[i])/(b-a))
      }
      xx.sort((a,b)=>a-b)
      for(let j=0;j<xx.length;j+=2)for(let x=Math.round(xx[j]);x<=xx[j+1];x++)dot(k,x,y)
    }
  }
  function shell(x:number,y:number,w:number,h:number,k=cloth){
    oval(ink,x,y,w,h)
    oval(shade,x,y,w-1,h-1)
    oval(k,x-1,y-1,w-2,h-2)
    stroke(trim,0,x-w+2,y-2,x-w+4,y-h+2,x,y-h+2)
    dot(shine,x-w+4,y-h+2)
  }
  function limb(k:number,r:number,...path:number[]){
    stroke(ink,r+1,...path)
    stroke(k,r,...path)
    stroke(k===shade?cloth:steel,0,...path.map((a,i)=>i%2?a:a-r))
  }
  function quadruped(mounted=false){
    const striped=body==='zebra',pig=body==='boar',cat=body==='cat'
    const y=(mounted?38:striped?33:40)+bob
    const base=mounted?leather:cloth
    stroke(shade,2,14,y,7,y-6,4,y-13+gait*3)
    if(striped||mounted)stroke(ink,1,6,y-8,4,y+7+gait*3)
    if(body==='wolf')poly(cloth,16,y-4,4,y-17+gait,6,y-6,12,y+2)
    for(const s of sides)for(const d of sides){
      const x=28+d*13+s*3,step=d*s*gait,foot=59-Math.max(0,step*3)
      limb(s===1?base:shade,2,x,y,x-d*3+step*2,y+10,x+d*2+step*4,foot-1)
      oval(striped||mounted?ink:trim,x+d*2+step*4+1,foot,3,1)
    }
    oval(shade,27,y+1,20,8);oval(base,27,y-2,19,7)
    oval(base,16,y,7,8);oval(base,39,y,7,9)
    stroke(trim,0,12,y-5,19,y-8,29,y-8)
    if(mounted)return
    if(striped)for(let x=12;x<44;x+=5)poly(ink,x,y-7,x+3,y-7,x+1,y+6,x-1,y-1)
    const v=y-(striped?21:pig?1:7)
    poly(shade,32,y-6,41,v-6,48,v-2,45,y+2,36,y+8)
    poly(cloth,35,y-6,43,v-5,49,v+2,41,y+3)
    if(striped)for(let j=0;j<5;j++)stroke(ink,1,39+j,v+4*j,45,v+4*j+2)
    if(pig||striped)for(let i=0;i<10;i++){
      const x=16+2*i
      stroke(ink,1,x,y-7,x-4,y-11-i%4)
    }
    if(cat)oval(trim,43,v-6,3)
    else poly(shade,40,v-2,39,v-13,48,v-5,51,v-12,51,v)
    oval(cloth,47,v,8,7)
    poly(trim,44,v+2,52,v,59,v+3,58,v+7,49,v+8)
    stroke(ink,1,50,v+5,58,v+5);oval(ink,58,v+2,2,1)
    stroke(ink,1,46,v-3,51,v-1);dot(shine,49,v-2)
    if(pig)stroke(ivory,1,53,v+7,57,v+4,58,v-1)
    if(cat)poly(ivory,52,v+4,55,v+4,53,v+12)
    if(cat||pig||body==='wolf'){
      for(let j=0;j<4;j++){
        stroke(shade,0,34+j*2,y-5,32+j*2,y-2,33+j*2,y)
        stroke(edge,0,11+j*3,y-5,10+j*3,y-3)
      }
      stroke(ink,0,44,v-4,48,v-2,50,v-2)
    }
    if(body==='wolf')for(let j=0;j<4;j++)poly(trim,39,v+j*2,45,v+j*2,35,v+j*2+5)
  }
  function crawler(){
    const sc=body==='scorpion',y=(sc?41:34)+bob
    if(sc){
      for(const [x,v] of [[23,36],[16,30],[13,23],[15,15],[21,10],[28,9],[35,12]])shell(x+gait,v,5,5)
      poly(gear==='venom'?trim:steel,35+gait,8,43+gait,13,44+gait,24,38+gait,17,33+gait,16)
    }
    for(const s of sides)for(let j=0;j<4;j++){
      const x=31+s*(26-j*4),v=y-15+j*5
      limb(shade,1,31+s*5,y+3,x,v,x+s*3,48+j*3+s*gait*(j%2?2:-2))
      stroke(cloth,1,x,v,x+s*2,v+6);oval(trim,x,v,2,1)
    }
    shell(31,y-7,sc?10:14,sc?9:13)
    for(let j=0;j<3;j++)for(const s of sides)stroke(edge,1,31,y-4*j,31+s*8,y-4*j-4)
    if(!sc)for(const s of sides){
      stroke(shade,1,31+s*2,y-16,31+s*9,y-11,31+s*5,y-5)
      for(let j=0;j<3;j++)oval(trim,31+s*(3+j*2),y-12+j*3,1)
    }
    shell(31,y+6,10,7)
    for(const s of sides){
      for(let j=0;j<3;j++)oval(shine,31+s*(2+j*2),y+5-j,1)
      poly(ivory,31+s*7,y+9,31+s*3,y+9,31+s*3,y+17)
      if(sc){
        const x=31+s*20,v=y+7+s*gait*2
        shell(x,v,7,6)
        poly(trim,x-5,v,x+4,v,x+s*5,v+11,x,v+5,x-s*5,v+9)
      }
    }
  }
  function elemental(){
    for(let j=0;j<12;j++){
      const x=31+Math.round(Math.sin(j+frame)*3),y=58-j*3
      oval(j%2?shade:edge,x,y,3+j,3)
      stroke(j%2?cloth:trim,1,x-j,y+1,x+1,y,x+j,y-2)
      dot(shine,x+j+4,y)
    }
    if(body==='wind'){
      for(let j=0;j<6;j++){
        const x=30+Math.round(Math.cos(frame+j)*3)
        oval(edge,x,24-j*3,15+j,4);oval(trim,x-1,23-j*3,13+j,2)
        stroke(shine,0,x-9,23-j*3,x+7,22-j*3)
      }
      return
    }
    for(const s of sides){
      limb(shade,4,31+s*8,23,31+s*19,30,31+s*24,41+s*gait*3)
      shell(31+s*15,24,8,7);shell(31+s*23,42+s*gait*3,6,7,trim)
    }
    shell(31,24+bob,13,12)
    for(let j=0;j<7;j++){
      const x=17+j*4
      poly(j%2?ember:trim,x,22,x+gait*2,5+j%3*4,x+5,14,x+7,22)
    }
    for(const s of sides)stroke(ink,1,31+s*3,24,31+s*8,21)
  }
  function bird(){
    for(const s of sides)limb(edge,1,28+s*3,36,26+s*4,47,29+s*(4+4*gait),59,34+s*(4+4*gait),60)
    limb(cloth,3,37,35,42,25,40,12+bob)
    shell(27,33+bob,15,9)
    for(let j=0;j<5;j++)stroke(j%2?shade:trim,1,28,31+j,9-j,31+j*3+gait)
    for(let j=0;j<4;j++)stroke(cloth,1,39,10,29-j*2,4+j*3+gait)
    shell(43,12+bob,6,6)
    poly(trim,47,11+bob,58,15+bob,47,16+bob)
    oval(ink,45,11+bob,1);dot(ivory,45,11+bob)
  }
  function weapon(k:string,x:number,y:number,s:number){
    if(['knife','knives','sword'].includes(k)){
      const n=k==='sword'?22:11
      stroke(wood,1,x-2*s,y+4,x+2*s,y-4)
      stroke(edge,1,x-2*s,y-6,x+6*s,y-2)
      poly(steel,x+s,y-5,x+5*s,y-3,x+10*s,y-n-6,x+6*s,y-n+1)
      stroke(ivory,0,x+2*s,y-5,x+10*s,y-n-5)
    }else if(k==='shield'){
      shell(x,y,8,12,metal);stroke(trim,1,x,y-9,x,y+8);stroke(trim,1,x-5,y-3,x+5,y-3)
    }else if(k==='bow'){
      stroke(wood,1,x-4,y-16,x+2,y-9,x+3,y+7,x-4,y+16)
      stroke(steel,0,x-4,y-16,x-4,y+16)
    }else if(k==='bag'){
      shell(x,y+5,5,6,leather);stroke(trim,0,x-3,y+4,x+3,y+4)
    }else if(k==='claws'){
      for(let i=-1;i<2;i++)stroke(ivory,0,x+i*2,y,x+i*2+s*2,y+6)
    }else if(k==='orbs'){
      oval(sky,x,y-5,5);oval(shine,x,y-6,3);oval(ivory,x,y-6,1)
      stroke(sky,0,x,y-5,x+gait*3,y-11,x-2,y-16)
    }else if(k!=='fist'){
      const v=y-(k==='staff'||k==='spear'?25:14)
      stroke(ink,2,x-s*2,k==='staff'||k==='spear'?58:y+7,x+s*2,v)
      stroke(wood,1,x-s*2,k==='staff'||k==='spear'?58:y+7,x+s*2,v)
      if(k==='spear')poly(steel,x-1,v+2,x+3,v-8,x+5,v+2)
      if(k==='club')stroke(leather,3,x+1,v+6,x+2,v)
      if(k==='staff'||k==='torch'){
        shell(x+2,v,4,5,k==='torch'?ember:trim)
        if(k==='torch')poly(trim,x-1,v,x+gait*3,v-9,x+6,v-2,x+3,v+2)
      }
      if(k==='hammer'){
        poly(metal,x-5,v-4,x+7,v-4,x+8,v+3,x-4,v+4)
        stroke(steel,1,x-4,v-3,x+6,v-3);stroke(trim,1,x+1,v-4,x+1,v+3)
      }
      if(k==='wrench'){oval(steel,x+2,v,5);oval(ink,x+2,v-3,3)}
      if(k==='pick')for(const d of sides)stroke(steel,1,x+2,v,x+2+d*5,v+1,x+2+d*8,v+5)
      if(k==='axe'||k==='axes'){
        poly(metal,x-s*2,v-2,x+s*9,v-6,x+s*9,v+6,x-s*2,v+2)
        stroke(ivory,1,x+s*9,v-6,x+s*10,v,x+s*9,v+5)
      }
    }
  }
  function humanoid(){
    const mounted=body==='centaur',small=body==='rat'||body==='dwarf'||body==='imp'
    const broad=['orc','brute','knight','golem','pig','hound','dwarf'].includes(body)
    const hunched=['pig','rat','hound','troll','imp'].includes(body)
    const robe=body==='robe'||head==='hood'&&body==='orc'
    const plate=['knight','golem','brute'].includes(body)||head==='helm'
    const x=mounted?38:31,w=broad?10:mounted?6:7
    const y=(mounted?10:small?23:hunched?16:12)+bob
    const belt=mounted?32:small?43:37+bob,shoulder=y+(hunched?3:7)
    const flesh=body==='orc'?moss:body==='troll'||body==='imp'?sky:body==='bone'?ivory:
      body==='dwarf'?metal:body==='hound'||body==='rat'||body==='pig'?hide:skin
    if(mounted)quadruped(true)
    else if(robe){
      poly(shade,23,belt,39,belt,46,60,16,60)
      poly(cloth,26,belt,35,belt,40,57,19,57)
      stroke(trim,1,32,belt,31,57,21,57);stroke(edge,0,38,belt,43,58)
    }else{
      for(const s of sides){
        const foot=x+s*(7+3*gait),knee=x+s*(6+2*gait),v=59-Math.max(0,gait*s*3)
        limb(shade,broad?4:3,x+s*4,belt,knee,belt+9)
        limb(plate?metal:leather,2,knee,belt+9,foot,v-2)
        shell(knee,belt+9,4,3,plate?steel:cloth)
        stroke(edge,1,knee-2,belt+12,knee+2,belt+12)
        stroke(coal,2,foot,v,foot+3,v)
        stroke(metal,0,foot,v-2,foot+3,v-2)
      }
    }
    if(body==='rat'){
      stroke(hide,1,x-4,belt,14,46,5,41,4,32,8,28)
      shell(x-8,y+4,9,10,wood);stroke(leather,1,x-13,y-2,x-9,y+12)
    }
    if(head==='hood'||body==='knight')poly(shade,x-w,shoulder,x+w,shoulder,x+14,53,x-16+gait*2,55)
    for(const s of sides){
      const u=x+s*(w+5),v=mounted?28:body==='troll'?44:belt-1
      const hand=v+s*gait*2-(gear==='orbs'?6:0)
      limb(body==='human'||hunched?flesh:cloth,broad?3:2,x+s*w,shoulder,u,v-7,u+s,hand)
      stroke(plate?metal:leather,2,u,v-6,u+s,hand-2)
      stroke(trim,0,u-2,v-5,u+2,v-5)
      if(plate||body==='dwarf'||body==='bone')shell(x+s*w,shoulder,6,5,plate?metal:cloth)
      if(body==='brute'||body==='bone')poly(steel,u-3,shoulder,u+s*2,shoulder-9,u+2,shoulder+2)
      if(gear==='torch'&&s===-1)weapon('knife',u+s,hand,s)
      if(s===1||['knives','axes','orbs','claws','fist'].includes(gear))weapon(gear,u+s,hand,s)
      if(s===-1&&gear==='hammer'&&body==='knight')weapon('shield',u,hand,s)
      oval(ink,u+s,hand,3,3);oval(flesh,u+s-1,hand-1,2,2)
    }
    poly(shade,x-w,shoulder-2,x+w,shoulder-2,x+6,belt,x+8,belt+4,x-7,belt+4,x-5,belt)
    poly(cloth,x-w,shoulder,x+w-1,shoulder-2,x+3,belt-2,x-5,belt)
    if(plate||body==='bone'){
      for(let j=0;j<3;j++){
        const t=shoulder+2+j*4
        stroke(ink,1,x-w+2+j,t,x,t+3,x+w-2-j,t)
        stroke(j===0?trim:steel,0,x-w+2+j,t-1,x,t+2,x+w-2-j,t-1)
      }
      oval(trim,x,shoulder+3,2);dot(shine,x,shoulder+2)
    }else{
      stroke(shade,1,x-4,shoulder+5,x-2,belt-2)
      stroke(head==='braid'?leather:edge,1,x+w-1,shoulder-1,x-5,belt)
      stroke(trim,0,x+4,shoulder,x,shoulder+5,x-4,shoulder)
    }
    stroke(leather,2,x-6,belt,x+6,belt);oval(trim,x+1,belt,2);dot(ink,x+1,belt)
    if(head==='bald'||body==='knight'||gear==='staff'){
      poly(cloth,x-3,belt+2,x+4,belt+2,x+2,54,x-3,50)
      stroke(trim,0,x-2,belt+3,x-2,50,x+2,53)
    }
    if(head==='hood'||body==='knight'){
      stroke(edge,0,x-9,belt+2,x-13,52)
      stroke(cloth,1,x-5,belt+5,x-8,53)
    }
    if(gear==='bow')stroke(steel,0,x-10,belt-1,x+18,belt-1)
    if(head==='scarf'||head==='mask')poly(trim,x-2,y+4,x-18,y+6+gait*3,x-9,y+8,x,y+7)
    const a=x+(hunched?3:1),r=broad?5:4
    oval(ink,a,y,r+1,6);oval(flesh,a,y,r,5)
    poly(body==='golem'?metal:leather,a-r,y-4,a+r,y-5,a+r,y-2,a-1,y-3,a-r,y+2)
    if(body==='troll'||body==='imp')for(const s of sides)poly(flesh,a+s*3,y-2,a+s*12,y-7,a+s*4,y+1)
    if(hunched&&body!=='troll'&&body!=='imp'){
      for(const s of sides)oval(leather,a+s*5,y-4,2,3)
      oval(flesh,a+4,y+3,5,2);oval(ink,a+8,y+2,1)
      stroke(ink,0,a+1,y+4,a+7,y+4)
    }
    if(['pig','orc','troll','brute'].includes(body))for(const s of sides)
      poly(ivory,a+3*s,y+5,a+6*s,y+1,a+5*s,y+6)
    if(body==='dwarf'||head==='beard')for(let j=-3;j<=3;j++)
      stroke(j%2?wood:leather,1,a+j,y+3,a+j-2,y+12-Math.abs(j))
    if(head==='braid'||head==='tuft')for(let j=0;j<5;j++)oval(leather,a-r-j,y-2+j*3,2)
    if(head==='mask'||head==='scarf'||head==='pirate')stroke(trim,1,a-r+1,y+2,a+1,y+4,a+r,y+2)
    if(head==='hood'||head==='helm'||head==='turban'){
      stroke(head==='helm'?metal:shade,2,a-5,y+2,a-4,y-4,a,y-6,a+5,y-3)
      stroke(trim,0,a-4,y-2,a,y-4,a+5,y-2)
    }
    if(['bristle','spikes','crest','ears'].includes(head))for(let j=-3;j<=3;j++)
      stroke(head==='crest'?trim:coal,1,a+j,y-4,a+j*2-3,y-11+Math.abs(j))
    if(head==='cap'||head==='straw'||head==='pirate'){
      const size=head==='straw'?12:7
      poly(cloth,a-size,y-3,a-4,y-7,a+3,y-7,a+size,y-3,a,y-2)
      stroke(edge,0,a-size,y-3,a+size,y-3)
    }
    if(head==='candle'||body==='rat'){
      stroke(ivory,1,a,y-6,a,y-11);oval(ember,a+gait,y-14,2,3);oval(shine,a,y-13,1,2)
    }
    for(const s of sides){
      stroke(ink,0,a+2*s+1,y+1,a+2*s,y,a+4*s,y-1)
      if(!hunched&&head!=='mask'&&head!=='scarf')stroke(leather,0,a,y+3,a+2,y+3)
      if(body==='pig'||body==='hound'){
        stroke(ink,0,a+s*2,y+1,a+s*4,y-2)
        stroke(wood,0,a+s*3,y+4,a+s*5,y+7)
      }
      dot(body==='bone'||hunched?trim:ivory,a+2*s+1,y)
      if(head==='goggles'){oval(ink,a+2*s,y,2);oval(trim,a+2*s,y,1)}
    }
  }
  if(['spider','scorpion'].includes(body))crawler()
  else if(['wolf','cat','boar','zebra'].includes(body))quadruped()
  else if(body==='wind'||body==='fire')elemental()
  else if(body==='bird')bird()
  else humanoid()
  // Upper-left light on material boundaries. Leave outlines and facial pixels intact.
  const highlights:Record<number,number>={2:18,3:6,4:2,5:3,7:8,10:19,11:20,12:16,13:8,14:13,15:7,16:7,17:14}
  const shadows:Record<number,number>={2:4,3:5,4:17,5:12,7:15,10:21,11:22,12:17,13:14,14:17,15:12,16:12}
  const outlined=grid.slice()
  grid.forEach((v,i)=>{
    if(v>1){
      const above=grid[i-64],left=grid[i-1]
      if(above!==v&&left!==v)outlined[i]=highlights[v]??v
      else if((grid[i+64]!==v||grid[i+1]!==v)&&above===v)outlined[i]=shadows[v]??v
    }
    if(!v&&(grid[i-64]||grid[i+64]||(i%64&&grid[i-1])||(i%64!==63&&grid[i+1])))outlined[i]=ink
  })
  return outlined
}
