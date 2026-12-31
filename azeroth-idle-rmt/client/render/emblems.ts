import type {Surface} from './core'

// Seven rows of seven bits, top to bottom. Ink outlines are derived once,
// never sampled from a sprite. Order follows the catalogue, starting at -1.
type Burst='shatter'|'rise'|'spiral'|'bolt'|'rain'|'claw'
const designs:[string,Burst,string][]=[
 ['3e222a3e1c0800','bolt','#ffd98a'], // recruit
 ['081c08001c141c','rise','#ffb043'], // kobolds
 ['003c7e0a101020','shatter','#ffca72'],
 ['0103070e341808','bolt','#ffb391'],
 ['492a1c7f1c2a49','spiral','#d5e0ee'], // web
 ['002a557f362200','claw','#efebe2'],
 ['00414163221c08','shatter','#ffd5aa'],
 ['1c2212061c3e08','claw','#a7d848'],
 ['0810212b3e1c08','rise','#9bf677'],
 ['02060e1c386010','bolt','#ff915a'],
 ['0e111d042c3808','spiral','#97ef52'],
 ['00412a142a4100','rain','#f3d5ad'], // 10
 ['00083e2a3e2200','shatter','#fbb766'],
 ['082a7749772a08','spiral','#e5a54c'],
 ['001c2249221c00','bolt','#efac89'],
 ['3e410e301c0608','spiral','#c5dfeb'],
 ['00152a54280000','claw','#f4cca6'],
 ['0103060c183010','rain','#ffd6a3'],
 ['00422412244800','bolt','#fff2d0'],
 ['09122449221000','claw','#ffd77b'],
 ['003c42423c0804','spiral','#e8b57c'],
 ['002a551c3e3e00','claw','#ef9263'], // 20
 ['03070e1c281428','bolt','#ffc995'],
 ['08142a5d361c08','rise','#96fb5d'],
 ['081c08492a1c08','rain','#85cfff'],
 ['010204081c3e08','bolt','#f9be95'],
 ['00221c36081c22','shatter','#ffb49f'],
 ['071c387e0c1830','bolt','#79c7ff'],
 ['7f4149552a1c08','shatter','#ffe5a3'],
 ['18383c08080808','claw','#f28567'],
 ['0c1e3f08102040','shatter','#ebb277'],
 ['083e0808081c08','bolt','#f4d681'], // 30
 ['1c3e2a3e141400','rise','#b4dfd0'],
 ['000b162c583000','rain','#fadf85'],
 ['0001061c382408','claw','#eac6a6'],
 ['7c7e7c10101010','shatter','#ff9358'],
 ['60412214080403','bolt','#eb774b'],
 ['002a3e3f1f0e00','shatter','#fff5b8'],
 ['00081c3e1c0808','rise','#ffcf58'],
 ['4224187e182442','claw','#ff9c59'], // Hogger
 ['040c3e7c180810','rise','#91fe68'],
 ['41221408142a14','bolt','#ff634d'], // VanCleef
 ['00060916284800','claw','#f8dc92'],
 ['0103064c382410','claw','#81f26e'],
 ['22773608142a41','rain','#e5bc72'],
 ['63221408142263','rise','#acc6da'],
 ['1020404141221c','claw','#92a6ff'],
 ['16291e131e121e','rise','#ffb955'], // Chen
 ['1c22554955221c','spiral','#ff9e45'],
 ['081c2a552a1c08','rain','#ffc16d'],
 ['003f3f04081020','shatter','#ff7f3b'],
 ['3e001c083e0808','rise','#ffe173'], // Whitemane
 ['081c083e081c14','bolt','#ffd17a'],
 ['7f63361c080808','claw','#ff8780'],
 ['1c3e2a2a1c0800','shatter','#fff59d'],
 ['08492a1c2a4908','rise','#ffe688'],
 ['082a1c083e0814','rain','#64b5ff'],
 ['152a542a142800','claw','#bbceeb'],
 ['003e7f3e08081c','shatter','#78cfff'],
 ['081422493e1c08','rise','#ff8445'],
 ['2143773e141008','claw','#ff995b'],
 ['101c3e3c101010','bolt','#f0ae63'], // 60
 ['2a2a2a1c080808','spiral','#7edfff'],
 ['08140022493600','rise','#ff882b'],
 ['414163361c0808','shatter','#ffc076'],
 ['3e552a3e141408','spiral','#ce86ff'],
 ['1e21405c40211e','claw','#bdd5ff'],
 ['083e6b3e6b3e08','rain','#a5c5e8'],
 ['41221436142241','claw','#90e5e9'],
 ['0004067f060400','bolt','#8cf5ed'],
 ['081c2a5d080814','shatter','#ffe87e'],
 ['6377361c081422','claw','#ff7553'], // 70
 ['060c187e0c1830','bolt','#78cfff'],
 ['41142a1c082a08','claw','#ffe0a8'],
 ['08497f1c080808','rise','#ffffaa'],
 ['200c067f060c20','rain','#c99eff'],
 ['087f3e1c08081c','shatter','#ffe173'],
 ['0e12204920120e','rain','#bdd5ff'],
 ['082a1c771c2a08','shatter','#78edff'], // ice
 ['08142249221c08','spiral','#f297ff'],
 ['021f25392a3040','rise','#87ea6b'],
 ['08492a3e1c0808','rain','#64b5ff'], // crown
 ['2a1c362a1c1408','spiral','#78edff'],
 ['0812242b3e1c08','rise','#ff732b'],
 ['082a5d492a1c08','shatter','#6bf763'],
 ['41226336140808','rise','#ff6235'],
 ['22414122414122','claw','#90ff44'],
 ['412a1c2a1c1408','spiral','#6bf763'],
 ['0113264c381020','rain','#f297ff'],
 ['4122773e140808','shatter','#ff732b'],
 ['22495522140800','rise','#ff957b'],
 ['001c2249221c08','spiral','#d596ff'],
 ['1c204c524c201c','spiral','#87ea6b']
]
export const emblems=designs.map(([bits,burst,ink])=>{
  const points:[number,number][]=[]
  for(let y=0;y<7;y++){
    const row=parseInt(bits.slice(2*y,2*y+2),16)
    for(let x=0;x<7;x++)if(row&(64>>x))points.push([x-3,y-3])
  }
  return {points,burst,ink}
})

// Six exposure steps. No persistent particles or per-tick random draws.
export function flourish(s:Surface,id:number,color:string,x:number,y:number,dir:number,age:number,scale=1){
  if(age<0||age>=1||s.mode==='Reduzido'||s.mode==='Econômico')return
  const {points,burst}=emblems[id+1]
  const frame=Math.floor(age*6),ctx=s.ctx
  const r=frame*3
  ctx.save()
  ctx.translate(Math.round(x),Math.round(y))
  ctx.scale(dir*scale,scale)
  ctx.globalAlpha=frame<4?1:(6-frame)/3
  if(frame<4){
    ctx.fillStyle='#100f24'
    for(const [a,b] of points)ctx.fillRect(a-1,b-1,3,3)
    ctx.fillStyle=frame===0?'#fffce2':color
    for(const [a,b] of points)ctx.fillRect(a,b,1,1)
  }
  for(let i=0;i<6;i++){
    const angle=i*Math.PI/3+(burst==='spiral'?frame*.44:.4)
    let a=Math.cos(angle)*(6+r),b=Math.sin(angle)*(6+r)
    if(burst==='rise'){a=(i-2.5)*3+Math.sin(i+frame)*2;b=-r-i%3*3}
    if(burst==='rain'){a=(i-2.5)*4-r*.4;b=r-i%3*4-9}
    if(burst==='claw'){a=r-i%3*5-4;b=6-r+(i%3)*3-(i>2?4:0)}
    if(burst==='bolt'){a=r+3-i%3*3;b=(i>2?-1:1)*(3+i%3*r*.32)}
    ctx.fillStyle=i%3?color:'#fff8cf'
    ctx.fillRect(Math.round(a),Math.round(b),burst==='bolt'?4:1,burst==='rain'||burst==='rise'?3:2)
  }
  ctx.restore()
}
