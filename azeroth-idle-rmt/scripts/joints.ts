import {cutLayers,depth,layers as pivots} from './depth'
import {sheets} from './cels'
import sharp from 'sharp'
import catalog from '../shared/data/azeroth-catalog.json'
import {gesture} from '../client/render/motion'

// Hand-placed joints on the 96 px gallery canvas. Negative reach marks a
// left-facing weapon. The last column controls the off-hand or paired wings.
// [spine X, waist Y, shoulder Y, reach from spine, swing degrees, off-hand ratio]
type Rig=[number,number,number,number,number,number]
export const joints:Record<number,Rig>={
  38:[49,54,30,17,22,.7],40:[48,51,26,14,16,.4],42:[47,49,27,-10,26,.3],
  43:[49,52,28,-19,29,.65],46:[48,58,31,19,18,.85],47:[48,55,33,-15,23,.7],
  50:[52,51,27,-9,16,.35],51:[47,53,27,14,18,.45],54:[48,53,26,-11,24,.4],
  55:[41,53,30,13,26,.67],56:[49,52,25,-13,17,.5],57:[49,56,30,-21,30,.3],
  59:[49,54,31,-17,28,.3],61:[48,46,25,14,19,.9],62:[46,50,26,11,15,1],
  63:[49,56,29,20,20,.6],64:[45,55,32,-14,20,.6],65:[48,55,33,16,11,.8],
  66:[51,50,32,-23,17,1],67:[49,50,29,19,28,.5],68:[53,53,35,-11,13,.85],
  69:[48,52,29,-13,20,.4],70:[47,54,29,-20,27,.5],71:[51,52,28,-14,22,.35],
  72:[48,53,28,-14,26,.3],73:[48,53,26,-12,22,.4],74:[48,49,28,-13,14,.8],
  75:[49,52,27,-17,22,.3],76:[48,49,24,10,19,.7],77:[46,55,35,8,16,.25],
  78:[50,54,31,-10,22,.35],79:[49,51,27,13,14,.9],80:[68,57,28,-13,26,.22],
  81:[48,52,30,-15,15,1],82:[47,50,31,-25,27,.75],83:[48,54,29,-18,21,.6],
  84:[47,53,29,19,14,1],85:[47,49,27,17,19,1],86:[47,55,33,16,14,.6],
  87:[49,54,29,-15,17,.7],88:[43,58,29,18,13,.45],89:[46,50,24,11,19,.5],
  90:[43,54,39,20,13,.85],91:[47,52,24,10,18,.8]
}
// [spine pitch, leading shoulder, knee compression, trailing shoulder].
// The first eight attack cels end just before contact, the last four release it.
type Cel=[number,number,number,number]
const rest:Cel[]=[[0,0,0,0],[0,.08,-1,.04],[.6,.15,-2,.12],[.2,.08,-1,.16]]
const flinch:Cel[]=[[-3,-.15,1,.12],[-7,-.25,3,-.08],[-4,.04,2,-.18],[-1,.1,1,.05]]
// Secondary motion lags the hands. Only loose fabric/fur below the belt
// participates, with a hard stop above the planted boots.
const cloth:Record<number,number>={
  38:-2,40:-1,42:1,43:-2,46:-2,50:2,51:-2,54:-1,55:-3,56:2,59:-1,
  61:2,62:-3,64:2,65:-4,67:-2,68:2,69:-1,70:-1,71:1,72:-1,73:2,74:-4,
  75:1,76:2,77:-4,78:3,79:2,80:2,81:-4,82:2,84:1,85:-2,86:-3,87:4,
  89:2,90:-2,91:3
}
const drag=[0,.1,.28,.15, 0,.12,.38,.65,.8,.24,-.1,-.7,-1,-.72,.32,.15, .1,.64,.42,-.18]
// Moving highlights, drawn in source space so that a glint cannot detach
// from an edge, or paint over the transparent part of a cutout.
const glints=[
  ['+'],[' + ','+#+',' + '],['  +  ','  #  ','+#@#+','  #  ','  +  '],
  ['  +  ',' +# +','##@##','+ #+ ','  +  '],[' + ','+#@',' + '],['#'],['+']
]
function inkCel(pixels:Buffer,id:number,frame:number,scale:number,side:number,astral:boolean){
  const exposure=frame-6
  if(exposure<0||exposure>=glints.length)return pixels
  const [x,y,u,v]=sheets[id][4]
  const fraction=[0,.08,.24,.48,.73,.92,1][exposure]
  const cx=Math.round((x+(u-x)*fraction)*scale),cy=Math.round((y+(v-y)*fraction)*scale)
  // Find the nearest solid pixel along narrow weapons and between paired blades.
  let ox=cx,oy=cy,best=65
  for(let j=cy-8;j<=cy+8;j++)for(let i=cx-8;i<=cx+8;i++){
    const d=(j-cy)**2+(i-cx)**2
    if(i>=0&&i<side&&j>=0&&j<side&&d<best&&pixels[(j*side+i)*4+3]){
      ox=i;oy=j;best=d
    }
  }
  if(best===65)return pixels
  const ink=Buffer.from(pixels)
  const h=catalog.heroes[id]
  const color=rgb((astral?h.shinyPalette:h.normalPalette)[1])
  const stamp=glints[exposure]
  for(const [j,line] of stamp.entries())for(const [i,ch] of [...line].entries()){
    const px=ox+i-(line.length>>1),py=oy+j-(stamp.length>>1)
    if(ch===' '||px<0||py<0||px>=side||py>=side)continue
    const k=(py*side+px)*4
    if(!pixels[k+3])continue
    for(let c=0;c<3;c++){
      const light=ch==='@'?255:ch==='#'?180+color[c]*.29:66+color[c]*.58
      ink[k+c]=Math.max(pixels[k+c],Math.round(light))
    }
  }
  return ink
}
const clamp=(v:number)=>Math.min(1,Math.max(0,v))
const rgb=(hex:string)=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16))
function tint(pixels:Buffer,id:number,side:number){
  const [base,trim]=catalog.heroes[id].shinyPalette.map(rgb)
  const ink=[17,15,32]
  for(let i=0;i<pixels.length;i+=4){
    const r=pixels[i],g=pixels[i+1],b=pixels[i+2]
    if(!pixels[i+3]||Math.max(r,g,b)<32||Math.min(r,g,b)>218||
       (r>g&&g>b&&r-b>40&&r>145&&i<34/96*side*side*4))continue
    const lum=(r+2*g+b)/510
    const a=lum<1?ink:base,z=lum<1?base:trim
    for(let k=0;k<3;k++)pixels[i+k]=Math.round(a[k]+(z[k]-a[k])*(lum<1?lum:lum-1))
  }
}

export async function articulate(source:Buffer,id:number,astral:boolean){
  const pixels=await sharp(source).ensureAlpha().raw().toBuffer()
  const lead=pixels.length===144*144*4
  const scale=lead?1.5:1,side=96*scale,pad=8*scale,cell=112*scale
  if(!lead&&pixels.length!==96*96*4)throw Error('A articulação requer uma pose de 96 ou 144 px')
  if(astral)tint(pixels,id,side)
  const [spine,hip,shoulder,reach,angle,off]=joints[id]
  const magic=['hover','channel','volley'].includes(gesture(id))
  const [pitchTrack,armTrack,knees,offTrack]=sheets[id]
  const strike=pitchTrack.map((p,i):Cel=>[p,armTrack[i]/10,knees[i],offTrack[i]/10])
  const keys=lead?rest:[...rest,...strike,...flinch]
  const width=4*cell,height=keys.length/4*cell
  const layers=cutLayers(pixels,id,scale)
  const [pivotX,pivotY]=pivots[id]
  const near=pivotX<spine?-1:1
  const sheet=Buffer.alloc(width*height*4)
  for(const [frame,[pitch,open,bend,trail]] of keys.entries()){
    const turn=depth[frame]*(id===90||id===88 ? .45 : 1)
    let nearest=Infinity,x0=0,y0=0
    const ink=inkCel(pixels,id,frame,scale,side,astral)
    const drift=(cloth[id]??0)*drag[frame]
    const tilt=pitch*(id===80?-1:1)*(magic?.45:1)*Math.PI/180
    const sin=Math.sin(tilt),cos=Math.cos(tilt)
    const arms=[-1,1].map(side=>{
      const main=Math.sign(reach)===side
      const wing=id===85||id===84||id===88
      const highStaff=id===77&&main
      const blade=id===80&&main
      const swing=side*angle*(main?open:trail*off)*(wing||highStaff||blade?-1:1)*Math.PI/180
      return {side,wing,highStaff,blade,x:spine+side*Math.abs(reach),sin:Math.sin(swing),cos:Math.cos(swing)}
    })
    for(let j=-pad;j<side+pad;j++)for(let i=-pad;i<side+pad;i++){
      const x=i/scale,y=j/scale
      const trunk=clamp((hip+14-y)/25)
      const dy=y-hip-bend*clamp((86-y)/32),dx=x-spine
      const hem=clamp((y-hip)/20)*clamp((85-y)/9)*clamp((Math.abs(dx)-3)/14)
      // The rib cage turns above the pelvis. The far shoulder recedes
      // while the belt counter-rotates. Keep head and boots at native scale.
      const chest=clamp((y-shoulder+12)/14)*clamp((hip+8-y)/19)
      const belt=clamp(1-Math.abs(y-hip-5)/15)
      const far=clamp(-near*dx/18)
      const u=x+trunk*(dx*(cos-1)+dy*sin)-hem*drift+
        turn*(chest*(dx*(.04+.09*far)-near*1.8)+belt*near*1.25)
      const v=hip+dy+trunk*(dy*(cos-1)-dx*sin)+turn*chest*(far*1.7-.5)
      const arm=arms[u<spine?0:1]
      const a=u-arm.x,b=v-shoulder
      const outer=(u-spine)*arm.side
      const margin=arm.blade?10:arm.highStaff?3:Math.abs(reach)*.48
      const influence=clamp((hip+18-v)/22)*clamp((outer-margin)/Math.max(5,Math.abs(reach)*.65))*
        (arm.wing||arm.highStaff||arm.blade?1:clamp((b+6)/16))
      const sx=Math.round(scale*(u+influence*(a*(arm.cos-1)+b*arm.sin)))
      const sy=Math.round(scale*(v+influence*(b*(arm.cos-1)-a*arm.sin)))
      const distance=(sx-pivotX*scale)**2+(sy-pivotY*scale)**2
      if(distance<nearest){nearest=distance;x0=i+pad;y0=j+pad}
      if(sx<0||sy<0||sx>=side||sy>=side)continue
      const from=(sy*side+sx)*4
      if(!pixels[from+3])continue
      const to=((Math.floor(frame/4)*cell+j+pad)*width+frame%4*cell+i+pad)*4
      const source=frame&&layers.cut[from/4]?layers.base:ink
      sheet.writeUInt32LE(source.readUInt32LE(from),to)
    }
    if(frame)layers.paint(frame,ink,sheet,width,cell,x0,y0)
  }
  return sharp(sheet,{raw:{width,height,channels:4}}).webp({lossless:true,effort:2}).toBuffer()
}
