import type {Page} from './Adventure'

// The same terrain sheets used in the arena, cropped above the ground plane.
const backdrops={Mapas:11,Box:15,Alquimia:4,Templo:22,Mercado:6,Carteira:17,Passe:16,VIP:18}
export function Panorama({page}:{page:Exclude<Page,'Combate'>}){
  const sheet='url(/pixel/zone-'+backdrops[page]+'.png)'
  return <i aria-hidden="true" className="panorama" style={{backgroundImage:[sheet,sheet,sheet].join(',')}}/>
}

const liquid=['#ef4949','#ff703b','#ff3572','#e52848','#91ed42','#41cfff']
const crystal=['#67eadb','#428eff','#d35cff','#ffb832']
const flasks=[
  'M9 8H15V11L18 14V20L16 22H8L6 20V14L9 11Z',
  'M9 8H15V12L20 17V20L18 22H6L4 20V17L9 12Z',
  'M9 8H15V10L19 12L21 16V19L18 22H6L3 19V16L5 12L9 10Z',
  'M9 8H15L20 12V18L16 22H8L4 18V12Z',
  'M9 8H15V11L21 9L19 18L15 22H9L5 18L3 9L9 11Z',
  'M9 8H15L21 13V17L15 22H9L3 17V13Z'
]
export function Relic({kind,tier}:{kind:'potions'|'orbs',tier:number}){
  const potion=kind==='potions'
  const hue=(potion?liquid:crystal)[tier]
  return <svg className="relic" viewBox="0 0 24 24" aria-hidden="true" shapeRendering="crispEdges">
    {potion?<g>
      <path d={flasks[tier]} stroke="#100f21" strokeWidth="3" fill="#263449"/>
      <path d={flasks[tier]} stroke="#a6d7ec" fill={hue}/>
      <path d="M10 8H14V12L17 14H7L10 12Z" fill="#28334a"/>
      <path d="M7 18L10 20H15L18 17L16 21H8Z" fill="#200627" opacity=".5"/>
      <path d="M9 2H15V6H9Z" fill="#bc6232" stroke="#1a1326" strokeWidth="2"/>
      <path d="M9 2H14V3H9ZM7 6H17V8H7Z" fill="#ffd47e"/>
      <path d="M8 8H16V9H8Z" fill="#93512e"/>
      <path d="M8 14H10V17H8ZM10 10H11V12H10Z" fill="#fffad8"/>
      {tier>=3&&<path d="M12 12L16 16L12 20L9 16Z M12 14L11 16L12 18L14 16Z" fill="#fff0a6" fillRule="evenodd"/>}
    </g>:<g>
      <path d="M8 3H16L21 8V16L16 21H8L3 16V8Z" stroke="#100d23" strokeWidth="3" fill={hue}/>
      <path d="M4 13L9 17H15L20 11V16L16 20H8L4 16Z" fill="#271046" opacity=".64"/>
      <path d="M6 10V8L9 5H13V6H10L7 10ZM12 7L13 11L17 12L13 13L12 17L11 13L8 12L11 11Z" fill="#fffce7"/>
      {tier>0&&<path d="M1 10L6 16L12 19L18 16L23 10L20 18L12 23L4 18Z" fill="#ffcd65" stroke="#613822"/>}
      {tier>1&&<path d="M1 2L9 4L12 0L15 4L23 2L18 9L16 5H8L6 9Z" fill="#ffe39d"/>}
      {tier===3&&<path d="M12 15L16 19L12 23L8 19Z" fill="#fc4053" stroke="#fff3af"/>}
    </g>}
  </svg>
}
