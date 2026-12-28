// Local pixel animation rig. Anchor points are in the 64px masked artwork.
// [head x, head y, radius, shoulder width, hip y]
const anchors={
  38:[30,15,5,10,40],40:[32,11,4,9,38],42:[33,11,4,7,39],43:[33,14,5,11,39],
  46:[32,15,5,11,43],47:[32,16,7,8,39],50:[39,16,4,6,39],51:[32,11,4,8,38],
  54:[32,12,4,8,38],55:[24,17,5,9,40],56:[32,11,4,8,38],57:[32,18,6,13,44],
  59:[36,21,6,11,43],61:[32,18,4,8,37],62:[30,17,4,8,41],63:[33,20,7,12,43],
  64:[33,17,4,7,39],65:[33,17,5,10,41],66:[30,25,7,14,45],67:[34,17,5,10,42],
  68:[35,12,4,6,37],69:[30,13,4,9,38],70:[33,16,5,11,42],71:[33,19,5,11,42],
  72:[32,13,4,9,39],73:[32,11,4,8,39],74:[32,13,4,7,37],75:[31,15,5,10,39],
  76:[33,12,4,6,37],77:[27,18,4,6,40],78:[38,15,4,8,39],79:[33,16,4,9,39],
  80:[43,19,5,9,42],81:[33,17,5,10,39],82:[31,17,6,11,39],83:[32,14,5,10,40],
  84:[32,15,5,10,40],85:[32,16,5,9,39],86:[30,21,5,9,41],87:[33,15,4,9,40],
  88:[19,33,6,10,44],89:[31,12,4,6,37],90:[32,32,8,13,45],91:[33,15,4,7,39]
}
const ink=0x100f20ff
const shade=(c,f)=>[24,16,8].reduce((v,s)=>v|(Math.min(255,Math.round((c>>>s&255)*f))<<s),255)>>>0
const round=Math.round
export function directions(strip,{id,pixelArt:{gear,body,head},normalPalette}){
  const [cx,cy,r,w,hip]=anchors[id]
  const [cloth,light,trim,hair]=normalPalette.map(hex=>parseInt(hex.slice(1)+'ff',16))
  const sheet=Buffer.alloc(256*320*4)
  const beast=[66,88,90].includes(id)
  const glides=beast||['robe','serpent','lich','fire'].includes(body)||[62,65,86].includes(id)
  const cast=['staff','fire','flame','skull','book','orb'].includes(gear)||id===81
  for(let row=0;row<5;row++)for(let frame=0;frame<4;frame++){
    const attack=row===4,back=row===3,profile=row===1||row===2||attack
    const stride=attack?0:[0,1,0,-1][frame]
    const reach=attack?[-3,1,6,3][frame]:0
    const bob=attack?[2,-1,0,1][frame]:frame===2?-1:0
    const grid=new Uint32Array(4096)
    function dot(x,y,c){
      x=round(x);y=round(y)
      if(x>0&&x<63&&y>0&&y<63)grid[y*64+x]=c
    }
    function line(x,y,u,v,c){
      const n=Math.max(1,Math.abs(x-u),Math.abs(y-v))
      for(let t=0;t<=n;t++)dot(x+(u-x)*t/n,y+(v-y)*t/n,c)
    }
    const shift=profile?round((32-cx)*.45):0
    const hx=cx+shift+reach+(profile?3:0),hy=cy+bob
    for(let y=1;y<63;y++)for(let x=1;x<63;x++){
      const foot=Math.max(0,(y-hip)/(61-hip))
      const side=x<cx+shift?-1:1
      const lean=reach*Math.min(1,(61-y)/35)
      const turn=profile?Math.min(3,Math.max(0,(cy+12-y)*.3)):0
      const swing=profile&&!glides?side*stride*foot*2:0
      const sx=round(cx+(x-cx-shift-turn-lean-swing)/(profile?.78:1))
      const sy=y-(attack?bob:0)
      if(sx<0||sx>=64||sy<0||sy>=64)continue
      let color=strip.readUInt32BE(4*(sy*256+(attack?0:frame)*64+sx))
      if(!(color&255))continue
      if(back)color=shade(color,.81)
      if(profile&&x<hx-5)color=shade(color,.78)
      dot(x,y,color)
    }
    if(profile&&!glides){
      // Two articulated legs, with the far boot in shade and a lifted heel.
      const pelvis=round(cx+shift+(32-cx)*.18)
      const radius=Math.max(2,round(w*.34))
      const step=attack?[0,4,6,3][frame]:stride*6
      for(let side of [-1,1]){
        const knee=pelvis+side*2+side*step*.6+2
        const heel=pelvis+side*2+side*step
        const floor=59-(side*step<0&&!attack?3:0)
        for(let i=-radius;i<=radius;i++){
          const edge=Math.abs(i)===radius
          const c=edge?ink:shade(trim,(side<0?.74:1.14)+i*.09)
          line(pelvis+side*2+i,hip-2,knee+i,hip+8,c)
          line(knee+i,hip+8,heel+i,floor-1,c)
          dot(knee+i,hip+8,edge?ink:shade(cloth,1.25))
          line(heel+i,floor-1,heel+i+2,floor-1,c)
          line(heel+i,floor,heel+i+3,floor,ink)
        }
      }
    }
    if(back&&beast){
      // Layered dorsal plates instead of a humanoid cloak.
      for(let y=18;y<51;y++){
        const width=round((id===88?7:13)*Math.sin((y-17)*Math.PI/35))
        for(let x=-width;x<=width;x++){
          const ridge=(y-round(Math.abs(x)*.5)+stride+64)%7
          dot(32+x,y,ridge===0?ink:ridge===1?light:shade(cloth,1.5-ridge*.12))
        }
      }
    }
    if(back&&!beast){
      // Mantle with staggered pleats and a double stitched hem.
      const length=glides?hip+5:hip+9
      for(let y=hy+r;y<=length;y++){
        const t=(y-hy-r)/(length-hy-r)
        const width=round(w*(.66+.47*t))
        for(let dx=-width;dx<=width;dx++){
          const x=cx+dx+round(t*stride*2)
          const hem=length-round(Math.abs(dx)*.35)
          if(y>hem)continue
          const fold=Math.cos(dx*1.25/(.6+t))
          dot(x,y,Math.abs(dx)===width||y===hem?ink:y===hem-2?light:
            shade(cloth,.75+.21*fold+.22*(1-t)))
        }
      }
      for(let a=-1;a<=1;a+=2){
        line(cx+a*(w-2),hy+r+1,cx,hy+r+6,trim)
        line(cx+a*3,hy+r+10,cx,hy+r+7,light)
        line(cx+a*3,hy+r+10,cx,hy+r+14,light)
      }
    }
    if((back||profile)&&!beast){
      // Redraw the nape or visible cheek, retaining horns, crests and headgear.
      const hood=['hood','helm','mask','skull','spikes'].includes(head)
      for(let dy=-r+1;dy<=r;dy++)for(let dx=-r;dx<=r;dx++){
        if(dx*dx+dy*dy>r*r+r)continue
        const x=hx+dx,y=hy+dy
        if(profile&&dx>0&&dy>=0)continue
        dot(x,y,shade(hood?trim:hair,.92-.32*dy/r+.18*Math.sin(dx*2)))
      }
      if(profile){
        line(hx+1,hy,hx+r,hy-1,ink)
        dot(hx+r-1,hy,light)
        dot(hx+r,hy,0xfff5daff)
        line(hx+r-2,hy+r-1,hx+r,hy+2,trim)
        if(!glides){
          const elbow=hx-5-stride*3,hand=elbow+4+reach
          for(let k=-3;k<=3;k++){
            const color=Math.abs(k)===3?ink:k===-2?light:shade(cloth,1-k*.14)
            line(hx-5+k,hy+r+4,elbow+k,hy+16,color)
            line(elbow,hy+16+k,hand,hy+14+k,color)
          }
        }
      }else if(head==='braid'||head==='mane'){
        for(let j=1;j<16;j++)line(hx-1+stride*j/9,hy+j,hx+1+stride*j/9,hy+j,shade(hair,j%3?1.25:.65))
      }
    }
    if(attack){
      const white=0xfffce7ff
      if(cast){
        const x=[42,46,53,58][frame],y=[30,26,24,23][frame],radius=[2,4,7,3][frame]
        for(let i=-radius;i<=radius;i++)for(let j=-radius;j<=radius;j++){
          const d=i*i+j*j
          if(d<=radius*radius)dot(x+i,y+j,d<radius*radius*.44?white:light)
        }
        for(let k of [-1,1]){
          line(x,y,x,y+k*(radius+4),white)
          line(x,y,x+k*(radius+3),y,white)
          dot(x-9,y+k*6,light)
        }
      }else if(gear==='bow'){
        const x=[29,35,44,52][frame]
        line(x-9,29,x+9,29,light)
        for(let i=-2;i<=2;i++)dot(x+9-Math.abs(i),29+i,0xffffffff)
      }else{
        const end=[-.92,-.19,.64,1.2][frame]
        if(!beast){
          const tx=33+23*Math.cos(end),ty=32+23*Math.sin(end)
          const hand=hx-1+reach
          for(let i=-1;i<=1;i++)line(hand,hy+14+i,tx,ty+i,i===0?white:trim)
          if(['hammer','axe','axes'].includes(gear)){
            for(let i=-3;i<=3;i++)line(tx+i+4*Math.sin(end),ty-4*Math.cos(end),
              tx+i-4*Math.sin(end),ty+4*Math.cos(end),Math.abs(i)===3?light:trim)
          }
        }
        for(let t=0;t<50;t++){
          const a=end-t*.021
          for(let k=0;k<(50-t)/11;k++){
            dot(33+(27-k)*Math.cos(a),32+(26-k)*Math.sin(a),k===0?white:light)
          }
        }
      }
    }
    grid.forEach((color,i)=>{
      const x=i%64,y=i>>6
      if(!color&&(grid[i-64]||grid[i+64]||grid[i-1]||grid[i+1]))color=ink
      sheet.writeUInt32BE(color,4*((64*row+y)*256+64*frame+(row===1?63-x:x)))
    })
  }
  return sheet
}
