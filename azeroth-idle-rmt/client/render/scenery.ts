import type {Bank,Surface} from './core'

// A single disposable, integer-grid scenery layer for each mounted view.
const cache=new WeakMap<Bank,{zone:number,layer:HTMLCanvasElement}>()
function paint(zone:number){
  const layer=document.createElement('canvas')
  layer.width=512;layer.height=270
  const ctx=layer.getContext('2d')!
  const ink='#141a32',stone='#364469',edge='#617aa0',gold='#d9a054',fire='#ffdb81'
  function rect(x:number,y:number,w:number,h:number,color:string){
    ctx.fillStyle=color
    ctx.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h))
  }
  function line(x:number,y:number,u:number,v:number,c:string,n=1){
    const len=Math.max(1,Math.ceil(Math.max(Math.abs(u-x),Math.abs(v-y))))
    for(let j=0;j<=len;j++)rect(x+(u-x)*j/len,y+(v-y)*j/len,n,n,c)
  }
  function needle(x:number,y:number,w:number,h:number,c:string,light:string){
    for(let j=0;j<Math.abs(h);j++){
      const r=Math.floor(w*j/Math.abs(h))
      rect(x-r,y+Math.sign(h)*j,2*r+1,1,c)
      rect(x-r,y+Math.sign(h)*j,Math.ceil(r*.7),1,light)
    }
  }
  function ring(x:number,y:number,r:number,c:string){
    for(let j=0;j<8*r;j++)rect(x+r*Math.cos(j*Math.PI/(4*r)),y+r*Math.sin(j*Math.PI/(4*r)),1,1,c)
  }
  function banner(x:number,y:number,c:string){
    rect(x-1,y-6,3,153-y,ink);rect(x-8,y,18,2,gold)
    rect(x-6,y+2,14,23,c);needle(x+1,y+34,8,-10,c,c)
    needle(x+1,y+5,4,8,fire,gold);needle(x+1,y+20,4,-8,gold,fire)
  }
  function tower(x:number,tip:number,foot:number,r:number,light:string,violet=false){
    const roof=tip+3*r
    const wall=violet?'#462d64':'#192647',trim=violet?gold:edge
    rect(x-r,roof,r*2+1,foot-roof,ink);rect(x-r+1,roof,r,foot-roof,wall)
    needle(x,tip,r+3,roof-tip,wall,violet?'#955eac':'#3e6096')
    for(let j=roof;j<foot-6;j+=17){
      rect(x-r-2,j,2*r+5,3,wall);rect(x-r-2,j,2*r+5,1,trim)
      for(const side of [-1,1])rect(x+side*Math.floor(r*.5),j+5,1,6,light)
    }
    rect(x,tip-4,1,5,trim);rect(x,tip-5,1,1,light)
  }
  function lodge(x:number,y:number,roof:string){
    rect(x-25,y,50,154-y,'#543435');rect(x-22,y+1,44,149-y,'#ba8556')
    for(let j=-24;j<=24;j+=12)rect(x+j,y,3,151-y,'#50303a')
    for(const j of [-18,-6,6,18]){
      rect(x+j-2,y+5,7,11,ink);rect(x+j-1,y+6,5,8,fire)
      rect(x+j+1,y+6,1,9,'#834538')
    }
    rect(x+11,y-22,7,20,'#623f42');rect(x+10,y-24,9,3,'#aa6950')
    needle(x,y-32,32,34,roof,'#527195')
    for(let j=1;j<6;j++)rect(x-j*5,y-31+5*j,10*j,1,ink)
    rect(x-31,y+1,63,2,ink);ring(x,y-12,5,gold);rect(x-2,y-14,5,5,fire)
  }
  switch(zone){
    case 0: lodge(243,125,'#273c68');banner(282,107,'#1a468c');break
    case 1: case 3: case 11:
      for(let j=-3;j<=3;j++)needle(275+j*12,108+Math.abs(j)*6,7,46,'#582d2f','#aa623c')
      for(const x of [252,298])line(x,151,x+(x<275?-14:14),95,'#e1b579',3)
      banner(275,81,zone===11?'#74432c':'#9b2e2e');break
    case 2:
      needle(255,49,24,103,'#794840','#b8754a')
      for(let i=0;i<4;i++){
        const a=.54+i*Math.PI/2
        for(let j=0;j<7;j++)line(255+Math.cos(a)*8-j*Math.sin(a),91+Math.sin(a)*8+j*Math.cos(a),255+Math.cos(a)*38-j*Math.sin(a),91+Math.sin(a)*38+j*Math.cos(a),j?'#e4b86e':ink)
      }
      rect(251,87,9,9,'#503036');break
    case 4: case 6:
      for(let i=0;i<8;i++){
        rect(254-i*6,94+i*7,23+i*12,8,zone===4?'#235151':'#a4684a')
        rect(254-i*6,94+i*7,23+i*12,2,zone===4?'#84af67':'#e2ad67')
      }
      rect(262,98,7,13,ink);if(zone===6)ring(265,76,12,fire);break
    case 5: case 8:
      for(const x of [183,209,236,317,333]){
        const y=115+x%20
        rect(x,y,5,156-y,ink);rect(x-5,y+6,15,4,ink)
        rect(x,y,1,18,zone===8?'#a3b052':edge)
      }
      if(zone===8)banner(268,91,'#54476a')
      break
    case 7: case 9: case 19:
      for(const x of [160,347]){
        for(let i=0;i<12;i++){ring(x,5+i*8,5,ink);rect(x-4,i*8+3,1,4,'#92523f')}
        rect(x-15,102,31,5,ink);rect(x-12,107,25,9,'#863936')
        rect(x-10,107,21,3,'#ff993d');rect(x-7,107,14,1,fire)
      }
      if(zone===9)tower(277,54,151,12,'#ff963f')
      if(zone===19)for(let j=0;j<7;j++)rect(253+j*2,87+j%3,2,62,j%2?'#ffc056':'#db5227')
      break
    case 10: case 12: case 20:{
      const glow=zone===10?'#d5ff61':'#81fc84'
      for(const d of [-1,1]){
        const x=264+d*37
        tower(x,45,153,9,glow)
        line(x,101,264,70,ink,8);line(x,101,264,70,glow,2)
      }
      for(let j=0;j<8;j++)rect(234-j*4,128+3*j,62+8*j,2,stone)
      ring(265,105,17,glow);ring(265,105,20,'#499f65')
      needle(265,76,6,27,glow,'#c9ff88');needle(265,129,6,-27,'#379559',glow)
      break
    }
    case 13:case 14:
      for(let i=0;i<7;i++){
        const x=206+i*15
        line(x,146,x+4,120+i*2,stone,5);line(x+4,120+i*2,x+14,111+i*2,'#c2d5e6',3)
        line(x,146,x+4,120+i*2,'#b3c4df',2)
      }
      if(zone===13)banner(330,91,'#2666a1')
      break
    case 15:
      for(let i=-3;i<=3;i++){
        const x=285+i*19,h=Math.abs(i)
        tower(x,19+23*h+(h===2?14:0),153,12-h*2,'#73dafa')
        needle(x,95+9*h,5,56-9*h,'#0b1834','#233962')
      }
      for(const d of [-1,1])for(let j=0;j<54;j++)rect(285+d*j,58+j+12*Math.sin(j/17),2,2,ink)
      needle(285,87,4,23,'#6bd7ff','#99f5ff');needle(285,133,4,-23,'#1676aa','#59d3fb')
      break
    case 16:
      lodge(260,118,'#78273c')
      for(const x of [227,293]){tower(x,56,153,8,fire);banner(x,100,'#a92b34')}
      ring(260,105,7,fire);break
    case 17:
      for(const x of [223,266,303]){
        const y=x===266?43:71
        rect(x,y,4,99,ink);rect(x-18,y+21,40,3,ink)
        for(let j=0;j<34;j++)rect(x-16-3*Math.sin(j/11),y+24+j,35,1,'#995c43')
        line(x,y+4,266,139,ink,2)
      }
      for(let j=0;j<16;j++)rect(200+j,134+j,132-j*2,1,j%5?'#573338':ink)
      break
    case 18:
      needle(262,147,68,-39,'#312451','#684491')
      for(const [x,y,r] of [[215,62,6],[241,37,9],[276,49,7],[301,29,9],[260,21,10]])tower(x,y,110,r,'#f6c6ff',true)
      rect(198,109,128,3,gold)
      for(const x of [233,269,301])needle(x,151-x%13,3,-24,'#a566d8','#ffc7ff')
      break
    case 21: tower(264,41,151,16,'#ff9565');banner(225,84,'#99313e');banner(303,84,'#99313e');break
    case 22:
      for(const r of [13,31,35,46])ring(261,85,r,gold)
      for(let i=0;i<12;i++)rect(259+39*Math.cos(i*Math.PI/6),83+39*Math.sin(i*Math.PI/6),5,5,fire)
      for(const x of [209,313])tower(x,42,153,8,'#8afafa')
      needle(261,55,8,30,'#65cfea','#c9ffff');needle(261,115,8,-30,'#366cb7','#80eeff')
  }
  return layer
}
export function scenery(s:Surface,zone:number,x:number,y:number){
  let item=cache.get(s.bank)
  if(item?.zone!==zone){
    item={zone,layer:paint(zone)}
    cache.set(s.bank,item)
  }
  s.ctx.drawImage(item.layer,x,y,s.w,s.h,0,0,s.w,s.h)
}
