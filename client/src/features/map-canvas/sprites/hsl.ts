export const channels=['outfitPrimary','outfitSecondary','trimColor','hairOrHelmColor','effectColor'] as const
type HSL={h:number,s:number,l:number}

export function toHsl(rgb:number):HSL{
  const r=(rgb>>16&255)/255,g=(rgb>>8&255)/255,b=(rgb&255)/255
  const max=Math.max(r,g,b),min=Math.min(r,g,b),d=max-min,l=(max+min)/2
  if(!d)return {h:0,s:0,l}
  const sector=max===r?(g-b)/d:max===g?(b-r)/d+2:(r-g)/d+4
  return {h:(sector*60+360)%360,s:d/(1-Math.abs(2*l-1)),l}
}

function rgb(h:number,s:number,l:number){
  const a=s*Math.min(l,1-l)
  function channel(n:number){
    const k=(n+h/30)%12
    return Math.round(255*(l-a*Math.max(-1,Math.min(k-3,9-k,1))))
  }
  return channel(0)<<16|channel(8)<<8|channel(4)
}

// Compare each distinct source color only once per sheet. Keep the alpha byte intact.
export function swapRamps(pixels:Uint8ClampedArray,normal:number[],shiny:number[]){
  if(normal.length!==channels.length||shiny.length!==channels.length)throw Error('Esperadas cinco cores por paleta')
  const source=normal.map(toHsl),target=shiny.map(toHsl)
  const cache=new Map<number,number>()
  function match(value:number){
    const p=toHsl(value)
    if(p.l<.10)return value
    let best=Infinity,result=value
    for(let i=0;i<source.length;i++){
      const base=source[i],delta=Math.abs(p.h-base.h)
      const dh=Math.min(delta,360-delta),ds=p.s-base.s,dl=p.l-base.l
      if(dh>14||Math.abs(ds)>.28||Math.abs(dl)>.32)continue
      const distance=(dh/14)**2+(ds/.28)**2+(dl/.32)**2
      if(distance>=best)continue
      best=distance
      const alt=target[i]
      result=rgb(alt.h,alt.s,Math.max(.08,Math.min(.95,alt.l+dl)))
    }
    return result
  }
  for(let i=0;i<pixels.length;i+=4){
    if(pixels[i+3]<=200)continue
    const key=pixels[i]<<16|pixels[i+1]<<8|pixels[i+2]
    let value=cache.get(key)
    if(value===undefined){value=match(key);cache.set(key,value)}
    pixels[i]=value>>16
    pixels[i+1]=value>>8&255
    pixels[i+2]=value&255
  }
}
