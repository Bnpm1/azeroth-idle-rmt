import type {Surface} from './core'
const digits=['75557','26227','71747','71717','55711','74717','74757','71111','75757','75717','02720','00700']
export function numberArt(ctx:CanvasRenderingContext2D,value:string,x:number,y:number,tint:string,size=1){
  const left=x-value.length*2*size
  for(let pass=0;pass<2;pass++){
    ctx.fillStyle=pass?tint:'#100d1c'
    const pad=1-pass
    for(let j=0;j<value.length;j++){
      const glyph=digits['0123456789+-'.indexOf(value[j])]
      for(let r=0;r<5;r++)for(let c=0;c<3;c++)if(Number(glyph[r])&(4>>c))
        ctx.fillRect(left+size*(j*4+c)-pad,y+size*r-pad,size+pad*2,size+pad*2)
    }
  }
}
export function effect(s:Surface,row:number,x:number,y:number,t:number){
  if(t<0||t>=1||s.mode==='Reduzido')return
  const art=s.bank.get('/pixel/effects.png')
  if(art)s.ctx.drawImage(art,64*Math.floor(t*8),64*row,64,64,Math.round(x)-32,Math.round(y)-32,64,64)
}
export class Bursts {
  private slots=Array.from({length:72},()=>({at:-Infinity,x:0,y:0,color:'',label:'',critical:false,dx:0,dy:0}))
  private head=0
  private particle=0
  add(at:number,x:number,y:number,value:string,color:string,critical=false){
    const slot=this.slots[this.head++%8]
    Object.assign(slot,{at,x,y,label:value,color,critical})
    for(let i=0;i<8;i++){
      const p=this.slots[8+this.particle++%64]
      Object.assign(p,{at,x,y:y+20,color,dx:Math.cos(i*.785)*22,dy:Math.sin(i*.785)*20-14})
    }
  }
  draw(s:Surface){
    const {time,ctx,mode}=s
    for(const p of this.slots){
      const t=(time-p.at)/640
      if(t<0||t>=1)continue
      if(p.label){
        const size=p.critical&&t<.3&&mode!=='Reduzido'?3:2
        const half=p.label.length*2*size+1
        const x=Math.max(half,Math.min(s.w-half,p.x))
        const lift=mode==='Reduzido'?0:Math.round(t*(p.critical?23:16))
        numberArt(ctx,p.label,x,Math.max(3,p.y-lift),p.color,size)
      }else if(mode==='Completo'||mode==='Compacto'){
        ctx.fillStyle=p.color
        ctx.fillRect(Math.round(p.x+p.dx*t),Math.round(p.y+p.dy*t+24*t*t),2,2)
      }
    }
  }
}
