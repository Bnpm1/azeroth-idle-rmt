// Coordinates on the reviewed 96px portrait. The moving outline is traced
// clockwise around the near limb and its prop. The second outline limits
// reconstruction to the surface formerly covered by that limb.
type Path=number[]
type Material='plate'|'hide'|'silk'|'wing'|'shell'|'flame'
type Angles=[number,number,number,number,number,number,number,number,number,number,number,number]
type Drawing=[
  pivotX:number,pivotY:number,radius:number,material:Material,
  silhouette:Path,under:Path,turn:Angles
]
export const layers:Record<number,Drawing>={
  38:[70,43,5,'hide',[62,41,78,36,80,69,65,73,63,59,66,51],[57,39,69,38,68,57,55,66],
    [3,7,15,24,32,24,7,-13,-26,-12,4,2]],
  40:[32,39,5,'plate',[20,36,38,36,37,49,33,64,20,63],[34,34,46,38,43,68,36,65],
    [-4,-8,-15,-23,-34,-19,1,21,34,15,-3,-1]],
  42:[31,43,3,'hide',[24,39,35,40,35,51,33,53,38,70,33,72,24,54],[34,39,44,37,45,76,36,76,35,58],
    [-5,-14,-29,-40,-27,-6,22,42,51,25,3,-3]],
  43:[27,40,6,'hide',[10,36,32,36,32,46,24,57,20,67,8,65],[30,34,45,38,42,61,28,59],
    [-3,-9,-16,-25,-30,-21,-2,15,29,17,3,-2]],
  46:[70,52,6,'hide',[61,49,80,46,83,75,68,74,66,62],[57,45,68,44,69,73,55,78],
    [4,16,25,30,17,-3,-22,-34,-24,1,12,4]],
  47:[67,54,5,'plate',[56,50,72,43,84,72,67,74,65,62],[52,44,63,50,61,66,53,68],
    [2,6,10,14,18,24,32,19,-5,-15,3,1]],
  50:[42,39,3,'silk',[8,38,37,45,39,36,44,36,43,48,60,48,60,52,35,53,25,68,9,64],[42,30,55,34,60,55,43,59,41,52],
    [-3,-8,-14,-22,-30,-39,-35,-22,4,12,5,1]],
  51:[29,39,5,'plate',[18,36,35,35,35,44,35,63,21,62],[32,34,45,39,42,58,36,47],
    [-2,-7,-13,-19,-27,-31,-21,-1,23,16,3,-2]],
  54:[65,39,4,'plate',[60,32,78,34,73,56,64,56,60,48],[53,31,64,36,62,54,54,58],
    [2,8,18,28,36,27,12,-8,-22,-13,3,1]],
  55:[48,46,4,'plate',[44,42,55,42,54,50,85,57,86,74,71,74,50,63,44,57],[35,40,50,41,50,60,40,64],
    [1,5,13,21,32,42,30,8,-18,-24,-11,-3]],
  56:[31,42,4,'hide',[23,38,36,38,35,50,33,62,25,62],[34,38,43,38,42,65,34,66],
    [-4,-14,-26,-31,-18,1,22,36,42,19,0,-3]],
  57:[25,39,7,'plate',[11,32,31,31,33,59,34,76,12,77],[29,34,44,32,41,78,29,79],
    [-4,-13,-26,-37,-46,-49,-32,-4,22,14,1,-2]],
  59:[32,41,7,'plate',[14,32,36,33,38,53,51,62,51,66,20,67,14,55],[31,29,49,33,51,76,30,77],
    [-2,-7,-15,-24,-36,-38,-19,9,26,21,9,2]],
  61:[67,39,3,'silk',[62,35,72,33,82,63,70,63,69,49],[58,34,65,36,65,56,58,60],
    [5,13,22,28,33,19,-4,-21,-29,-11,6,3]],
  62:[61,36,4,'silk',[56,31,69,30,71,56,64,61,57,51],[47,30,61,30,68,64,50,62],
    [2,5,13,21,32,36,27,12,-8,-13,1,2]],
  63:[28,44,7,'hide',[3,39,31,35,33,48,28,64,12,63],[29,34,43,37,40,60,31,62],
    [-2,-8,-16,-23,-29,-32,-20,-5,15,18,7,1]],
  64:[28,50,4,'hide',[19,48,32,47,31,63,30,77,20,77],[27,47,39,48,39,59,31,53],
    [-6,-12,-26,-36,-14,7,21,29,34,11,-4,-2]],
  65:[55,47,5,'plate',[48,42,58,41,60,52,74,54,72,67,61,67,56,84,47,85,50,62],[42,39,67,41,75,85,45,89],
    [4,13,24,32,21,-6,-25,-37,-26,-9,7,2]],
  66:[22,51,8,'shell',[4,45,27,44,35,55,28,67,11,80,3,77],[23,43,40,42,39,63,28,58],
    [-2,-6,-14,-22,-29,-19,-3,15,26,14,2,0]],
  67:[24,48,6,'hide',[1,25,19,30,23,45,30,44,35,53,25,75,11,72,9,54,3,50],[28,39,42,42,37,64,28,60],
    [5,13,24,33,28,10,-9,-29,-33,-13,4,1]],
  68:[39,44,4,'plate',[3,20,27,38,38,40,43,40,55,44,56,48,71,49,85,38,91,52,70,63,45,55,22,51,5,43],[37,38,56,37,61,58,38,61],
    [-1,-3,-7,-10,-13,-17,-14,2,9,5,1,-1]],
  69:[30,42,4,'plate',[23,37,35,38,36,48,33,62,22,61],[34,36,47,40,44,64,33,63],
    [-3,-10,-18,-25,-33,-27,-16,2,21,10,1,-1]],
  70:[24,46,8,'hide',[7,36,27,36,32,49,33,83,10,83,6,65],[30,35,47,38,42,72,33,70],
    [-5,-12,-23,-34,-37,-28,-15,10,29,24,7,0]],
  71:[31,47,6,'plate',[20,43,36,42,37,68,25,72,18,60],[33,40,46,39,45,72,33,73],
    [-3,-7,-13,-22,-30,-36,-29,-7,13,9,1,-2]],
  72:[33,42,5,'plate',[25,39,38,40,38,48,70,80,63,89,35,65,29,53],[31,35,62,33,66,92,52,91,49,70,46,89,39,91],
    [-2,-9,-15,-25,-35,-29,-13,8,22,12,2,0]],
  73:[31,42,4,'hide',[20,30,37,34,34,51,28,85,20,83],[35,32,44,37,42,63,34,61],
    [-1,-4,-10,-16,-23,-32,-28,-15,9,6,1,0]],
  74:[35,43,4,'hide',[28,36,40,36,39,49,37,60,28,59],[24,35,45,35,45,64,28,59],
    [-3,-7,-12,-19,-26,-33,-36,3,18,8,-3,-1]],
  75:[34,42,6,'plate',[14,30,35,34,41,48,58,41,64,58,52,77,33,96,19,96,26,72,32,58,25,45],[33,33,60,33,64,64,48,75,32,77],
    [-2,-8,-15,-23,-29,-33,-24,-6,14,9,1,0]],
  76:[36,42,4,'silk',[30,35,41,36,41,48,37,56,26,52],[39,35,48,39,48,60,38,61],
    [-2,-7,-14,-20,-27,-33,-23,-9,15,10,4,0]],
  77:[50,25,3,'silk',[49,25,51,15,69,0,79,0,65,24,52,31,49,32],[41,20,49,19,52,37,43,40],
    [-2,-5,-10,-15,-20,-25,-17,-4,15,7,2,0]],
  78:[42,46,4,'silk',[10,51,36,50,39,40,46,40,46,55,17,66],[42,38,53,44,51,63,42,62],
    [-3,-7,-14,-22,-28,-33,-25,-10,16,8,1,-1]],
  79:[63,46,4,'silk',[59,40,68,39,72,78,61,73],[52,40,62,40,65,67,53,71],
    [3,8,15,21,29,32,24,10,-13,-9,2,1]],
  80:[55,47,5,'plate',[1,36,49,46,50,40,60,40,59,63,49,61,44,56,2,45],[57,36,68,36,67,66,56,67],
    [1,4,8,12,18,23,30,17,-9,-15,-6,-1]],
  81:[66,34,4,'silk',[64,29,74,30,89,41,87,51,62,42],[55,26,67,29,66,43,54,41],
    [3,8,15,22,30,36,25,8,-14,-9,2,1]],
  82:[14,46,8,'flame',[1,36,20,37,22,62,17,70,1,70],[19,35,29,35,28,51,20,52],
    [-2,-7,-12,-19,-24,-26,-14,4,28,21,6,0]],
  83:[26,43,8,'flame',[14,34,33,34,34,62,17,63],[31,33,44,36,41,65,31,60],
    [-3,-10,-15,-22,-29,-31,-14,9,25,16,4,0]],
  84:[76,42,5,'plate',[69,38,82,34,85,62,72,63],[58,35,75,35,84,80,74,69,61,66],
    [2,8,13,21,27,23,14,1,-18,-12,2,1]],
  85:[59,22,5,'wing',[59,19,68,0,95,0,95,69,68,63,65,39],[47,14,64,16,69,55,50,55],
    [4,9,18,13,2,-8,-4,8,16,10,1,-2]],
  86:[56,54,6,'hide',[45,49,62,46,60,68,40,77,36,65],[37,44,63,45,65,79,32,78],
    [2,7,12,20,26,34,28,16,-7,-14,1,2]],
  87:[36,44,5,'silk',[26,37,41,37,41,73,17,79,12,70,15,50],[35,36,48,36,48,77,38,76],
    [-3,-9,-15,-24,-30,-26,-13,1,19,9,-3,-1]],
  88:[55,27,6,'wing',[47,5,65,2,94,4,92,77,68,75,52,63],[44,17,61,17,59,65,46,66],
    [2,6,12,15,8,-3,-6,1,10,8,3,0]],
  89:[53,36,3,'plate',[49,31,59,30,61,53,53,61,49,52],[44,30,54,33,53,55,43,60],
    [2,11,18,26,16,-5,-9,10,21,12,0,-1]],
  90:[61,28,6,'shell',[36,13,75,8,90,25,89,55,80,52,62,34,40,31],[34,26,66,19,83,34,85,61,42,74],
    [1,5,10,15,14,6,-4,-9,4,10,4,1]],
  91:[59,40,3,'silk',[55,34,65,33,67,54,58,57],[49,32,60,32,63,57,50,58],
    [3,9,18,26,32,29,16,-5,-18,-9,1,0]]
}

// The base cel is the registration reference. The other three rest cels,
// twelve strike cels and four damage cels each have their own depth stops.
export const depth=[0,.03,.07,.04, .04,.11,.19,.24,.29,.2,.34,.69,1,.67,.31,.08, -.14,-.26,-.15,-.04]
const lift=[0,0,-1,0, 0,-1,-2,-3,-4,-5,-4,-2,1,2,1,0, 1,2,1,0]
const arc=[0,2,4,2, 0,0,0,0,0,0,0,0,0,0,0,0, -4,-10,-6,-1]
function inside(p:Path,x:number,y:number){
  let yes=false
  for(let i=0,j=p.length-2;i<p.length;j=i,i+=2){
    const a=p[i+1],b=p[j+1]
    if((a>y)!==(b>y)&&x<p[i]+(p[j]-p[i])*(y-a)/(b-a))yes=!yes
  }
  return yes
}
function shade(pixel:number,value:number){
  const channel=(n:number)=>Math.max(0,Math.min(255,Math.round(((pixel>>>n)&255)*value)))
  return (0xff000000|channel(16)<<16|channel(8)<<8|channel(0))>>>0
}
// Facets of an exposed joint, from the top rim to the underside.
const facets:Record<Material,number[]> = {
  plate:[.38,1.68,1.2,.85,.54,.32],
  hide:[.48,1.17,.95,.73,.64,.42],
  silk:[.55,1.3,.79,1.08,.62,.45],
  wing:[.36,1.22,.6,.8,.56,.33],
  shell:[.32,1.54,1.13,.64,.87,.39],
  flame:[.75,1.48,1.16,1.33,.93,.6]
}

// Replacement pixels in the negative space of a lifted blade. Indices
// select shadow, half tone, edge and specular from the local armour.
const plates:Record<number,[number,number,string[]]>={
  72:[34,55,[ // sash, overlapping knee plates and inside edge of the greave
    ' 011112211100011221111000  ',
    ' 012232211110012332211100  ',
    '  0112122211000122221110   ',
    '  0011222110000112211100   ',
    '  0123311000000011223210   ',
    '   012221100  0011232100   ',
    '   01122100    011222110   ',
    '   00111000    001111100   ',
    '    0122110    0123322100  ',
    '    1233210    1232222110  ',
    '    1222210    1222122210  ',
    '    0111100    0111111100  ',
    '    0122100    012322210   ',
    '    0123100    012221110   ',
    '    0122100    012211100   ',
    '    0122100    012211100   ',
    '    0111100    012111100   ',
    '    0011100    011111000   ',
    '    0112100    012221110   ',
    '               012332210   ',
    '               012222110   ',
    '               011211100   ',
    '               001111000   ',
    '               012211100   ',
    '               012211100   ',
    '               012222110   ',
    '               0111222210  ',
    '                001111100  ',
    '                 0000000   '
  ]],
  75:[31,57,[ // gold piping around the recessed blue tabard
    '   0123210011221122221100 ',
    '   0122100011221122211100 ',
    '   0122100011221122111100 ',
    '   0122100011221122111100 ',
    '   0122100011221122111100 ',
    '   0122100011221122111100 ',
    '   0122100011221122111100 ',
    '   0122100011221122111100 ',
    '   0122100011221122111100 ',
    '   0122100011221122111100 ',
    '   0122100011221122111100 ',
    '   0122100011221122111100 ',
    '   0123210011221122111100 ',
    '   012332100112112111100  ',
    '    0123321001111211100   ',
    '     01123321111111100    ',
    '      001123321111100     ',
    '        001122222100      ',
    '          00111100        ',
    '            0000          '
  ]],
  80:[54,46,[ // mail at the sword elbow
    '  00122110',' 012332210','0122211000','0111012211','0012322110',
    '0122111000','0111012211','0012322110','0122111000','0111012211',
    '0012322110','0122111000','0111012211','0012322110','0122111000'
  ]]
}
// Pixel rotation can strand chips along the previous contour. Retain floating
// ornaments of the source (feathers, motes, tendrils) on the relevant rigs.
function trimChips(sheet:Buffer,start:number,width:number,cell:number,id:number){
  const seen=new Uint8Array(cell*cell)
  const queue=new Int32Array(cell*cell)
  const offset=(k:number)=>start+(Math.floor(k/cell)*width+k%cell)*4
  const keepDetached=[61,62,64,81,85,90].includes(id)
  for(let k=0;k<seen.length;k++){
    if(seen[k]||!sheet[offset(k)+3])continue
    queue[0]=k
    seen[k]=1
    let count=1
    for(let n=0;n<count;n++){
      const at=queue[n]
      for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++){
        const adjacent=at+j*cell+i
        if(adjacent<0||adjacent>=seen.length||seen[adjacent]||!sheet[offset(adjacent)+3])continue
        seen[adjacent]=1
        queue[count++]=adjacent
      }
    }
    if(count<(keepDetached?3:36))for(let i=0;i<count;i++)sheet.writeUInt32LE(0,offset(queue[i]))
  }
}

export function cutLayers(pixels:Buffer,id:number,scale:number){
  const [px,py,r,material,path,hidden,turn]=layers[id]
  const side=96*scale
  const cut=new Uint8Array(side*side)
  const base=Buffer.from(pixels)
  const colours:number[]=[]
  const cx=Math.round(px*scale),cy=Math.round(py*scale)
  for(let y=0;y<side;y++)for(let x=0;x<side;x++){
    const k=y*side+x
    if(!pixels[k*4+3])continue
    if(Math.hypot(x-cx,y-cy)<r*scale)colours.push(pixels.readUInt32LE(k*4))
    if(inside(path,x/scale,y/scale)){
      cut[k]=1
      base.writeUInt32LE(0,k*4)
    }
  }
  const luma=(c:number)=>(c&255)+2*((c>>8)&255)+((c>>16)&255)
  colours.sort((a,b)=>luma(a)-luma(b))
  const mid=colours[Math.floor(colours.length*.68)]??pixels.readUInt32LE((cy*side+cx)*4)
  // Reconstruct the plates/cloth behind the lifted prop from either side
  // of its contour. Stop at the traced body outline, never bridge empty air.
  for(let y=0;y<side;y++)for(let x=0;x<side;x++){
    const k=y*side+x
    if(!cut[k]||!inside(hidden,x/scale,y/scale))continue
    let pigment=mid
    search:for(let d=1;d<=18*scale;d++){
      for(const a of [k-d*side,k+d*side,k+(px<48?d:-d)]){
        if(a>=0&&a<cut.length&&!cut[a]&&pixels[a*4+3]){
          pigment=pixels.readUInt32LE(a*4)
          break search
        }
      }
    }
    const seam=Math.floor((x+y*.26)/scale)%7
    base.writeUInt32LE(shade(pigment,seam===0?.48:seam===1?.85:.69),k*4)
  }
  const patch=plates[id]
  if(patch){
    const [left,top,rows]=patch
    const trim=colours[Math.floor(colours.length*.9)]??mid
    const shades=[shade(mid,.29),shade(mid,.72),trim,shade(trim,1.4)]
    for(let y=0;y<side;y++)for(let x=0;x<side;x++){
      const k=y*side+x
      const mark=rows[Math.floor(y/scale)-top]?.[Math.floor(x/scale)-left]
      if(cut[k]&&mark)base.writeUInt32LE(mark===' '?0:shades[Number(mark)],k*4)
    }
  }
  return {base,cut,paint(frame:number,ink:Buffer,sheet:Buffer,width:number,cell:number,x0:number,y0:number){
    const sign=px<48?-1:1
    const degrees=turn[frame-4]??sign*arc[frame]
    const angle=degrees*Math.PI/180
    const sn=Math.sin(angle),cs=Math.cos(angle)
    const z=depth[frame]
    const wing=material==='wing'
    const reach=wing?1:Math.min(4,r*.65)
    const ex=x0+Math.round(sign*reach*z*scale)
    const liftScale=id===77 ? .1 : wing ? .4 : .75
    const ey=y0+Math.round(lift[frame]*scale*liftScale)
    const start=(frame%4*cell+Math.floor(frame/4)*cell*width)*4
    const tones=facets[material]
    const radius=r*scale*(1+.13*z)
    // Close the back of the rotating socket. Its upper lip stays under the
    // shoulder and the wrist covers the lower lip on the forward stroke.
    const lip=Math.ceil(r*scale)
    for(let j=-lip-2;j<0;j++){
      const span=Math.max(1,Math.round(lip*(1+j/(2*lip+6))))
      for(let i=-span;i<=span;i++){
        const x=x0+i,y=y0+j
        if(x<1||x>=cell-1||y<1||y>=cell-1)continue
        const dest=start+(y*width+x)*4
        if(sheet[dest+3])continue
        const bevel=i===-span||i===span?0:i===1-span?1:i<0?2:4
        sheet.writeUInt32LE(shade(mid,tones[bevel]),dest)
      }
    }
    // Separate projected length from thickness. The limb shortens as the
    // knuckles come forward, while the hand gains volume.
    const length=1-(wing?.22:.16)*Math.abs(z)
    const breadth=1+.11*z
    for(let y=1;y<cell-1;y++)for(let x=1;x<cell-1;x++){
      const dx=x-ex,dy=y-ey
      const u=(dx*cs+dy*sn)/(wing?length:breadth)
      const v=(dy*cs-dx*sn)/(wing?breadth:length)
      const sx=Math.round(cx+u),sy=Math.round(cy+v)
      const to=start+(y*width+x)*4
      // Draw the short connecting volume and its curved rim under the hand.
      const t=Math.max(0,Math.min(1,(dx*(x0-ex)+dy*(y0-ey))/((x0-ex)**2+(y0-ey)**2||1)))
      const ax=dx-(x0-ex)*t,ay=dy-(y0-ey)*t
      const dist=ax*ax+ay*ay
      if(dist<=radius*radius){
        const band=Math.max(0,Math.min(5,Math.floor(3+2.7*(ay+.24*ax)/radius)))
        const shadeIndex=dist>(radius-.8)**2?0:band
        sheet.writeUInt32LE(shade(mid,tones[shadeIndex]),to)
      }
      if(sx<0||sy<0||sx>=side||sy>=side)continue
      const k=sy*side+sx
      if(!cut[k])continue
      const col=ink.readUInt32LE(k*4)
      sheet.writeUInt32LE(shade(col,1+z*.08),to)
    }
    trimChips(sheet,start,width,cell,id)
  }}
}
