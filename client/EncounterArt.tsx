// Pixel reliefs for the three rotating public bosses and guild strongholds.
const colors=[
  ['#4e201a','#992b1c','#e95327','#ffca58','#fff4bb'],
  ['#132443','#224777','#3d9ab5','#9ff4ff','#e6fcff'],
  ['#322251','#594080','#9a72cd','#dbb6ff','#fcf6ff']
]
export function EncounterArt({mode,cycle,hit}:{mode:number,cycle:number,hit:number}){
  const theme=mode?(cycle+2)%3:cycle
  const [shadow,stone,edge,fire,light]=colors[theme]
  return <div className="relief" aria-hidden="true" style={{background:'radial-gradient(ellipse at bottom,'+stone+',#080d18 80%)'}}>
    <svg viewBox="0 0 160 54" shapeRendering="crispEdges">
      <circle cx="80" cy="27" r="24" fill={edge} opacity=".28"/>
      <circle cx="80" cy="27" r="21" fill="none" stroke={fire} opacity=".45"/>
      {Array.from({length:45},(_,i)=><rect key={i} x={(17*i)%159} y={(i*i+5*i+9)%47} width="1" height="1" opacity=".6" fill={light}/>)}
      {[-1,1].map(side=><g key={side} transform={'translate(80 0) scale('+side+' 1)'}>
        <path d="M0 54H80V25H76V22H70V29H64V33H61V28H56V26H51V35H42V29H37V22H32V32H26V40H0Z" fill={shadow}/>
        <path d="M0 54H80V41H72V36H66V43H58V45H49V35H44V40H38V45H27V50H0Z" fill="#090d18"/>
        {mode?<g>
          {[0,14,28].map((x,i)=><g key={x} transform={'translate('+x+' '+i*7+')'}>
            <path d="M-1 54V14H8V18H10V23H8V36H12V54Z" fill="#0b0914"/>
            <path d="M0 17V12H2V9H4V5H5V9H7V12H9V17Z" fill={edge}/>
            <path d="M4 5V10H3V13H2V16H0V12H2V9H4Z" fill={fire}/>
            <path d="M0 18H8V21H7V37H1V23H0Z" fill={stone}/>
            <path d="M0 18H8V19H0ZM2 21H3V35H2Z" fill={edge}/>
            <path d="M4 22H5V26H4ZM4 29H5V33H4Z" fill={fire}/>
          </g>)}
          <path d="M0 54V31H4V33H8V36H11V40H18V37H22V40H26V37H29V41H34V38H37V54Z" fill="#100f1b"/>
          <path d="M0 32H4V34H7V37H9V41H36V42H8V38H6V35H3V34H0Z" fill={edge}/>
          <path d="M0 54V40H3V43H5V54Z" fill={fire}/><path d="M0 54V44H2V47H3V54Z" fill={light}/>
          {[13,21,29].map(x=><rect key={x} x={x} y="45" width="2" height="4" fill={fire}/>)}
        </g>:<g>
          <path d="M0 54V15H10V19H14V29H18V24H27V27H33V32H38V41H41V54Z" fill="#100f17"/>
          <path d="M10 44V35H15V29H21V26H26V29H31V34H35V40H25V36H20V40H16V46Z" fill={stone}/>
          <path d="M14 33H19V29H25V28H27V30H31V33H25V31H20V35H14Z" fill={edge}/>
          <path d="M18 48V43H24V40H34V43H29V45H25V48Z" fill={edge}/>
          <path d="M20 46V44H26V42H34V43H28V45H24V46Z" fill={fire}/>
          {cycle===0?<path d="M5 21V14H9V12H15V9H19V4H21V15H19V18H14V21Z" fill={edge}/>:
            cycle===1?<path d="M7 24V14H11V8H14V13H17V10H21V14H24V11H27V19H21V22H14V27Z" fill={edge}/>:
            <path d="M5 23V10H8V4H10V12H14V15H21V12H25V9H30V15H27V18H21V21H14V24Z" fill={edge}/>}
          <path d="M0 14H7V16H12V21H14V28H11V35H8V39H0Z" fill={stone}/>
          <path d="M0 12H3V16H8V18H11V22H5V20H2V24H0Z" fill={edge}/>
          <path d="M1 26V24H5V23H12V26H9V30H4V28H1Z" fill="#0c0913"/>
          <path d="M3 26H6V25H10V27H8V28H4Z" fill={fire}/>
          <rect x="5" y="26" width="2" height="2" fill={light}/>
          <path d="M0 30H4V32H9V34H7V37H0ZM0 46H3V44H8V41H12V47H8V50H4V53H0Z" fill={shadow}/>
          <path d="M0 34H4V35H6V36H0ZM0 42H2V43H4V46H2V48H0Z" fill={fire}/>
          <path d="M7 31H9V34H7ZM0 12V8H1V13H2V17H0Z" fill={light}/>
        </g>}
      </g>)}
    </svg>
    {hit>0&&<b>−{hit.toLocaleString('pt-BR')}</b>}
  </div>
}
