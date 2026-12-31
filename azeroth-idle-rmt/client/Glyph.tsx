const names=['crossed-swords','compass','castle-emblem','droplet','rune-stone','gavel','trophy','gold-bar','sun-symbol','orb','gem','credit','coins','clock','dragon','exit','arrow','close','check','lock','emerald','refresh','soul','shield']
export function Glyph({name}:{name:string}){
  return <i aria-hidden="true" className="sigil" style={{backgroundPositionX:(-16*names.indexOf(name))+'px'}}/>
}
const icon=(name:string)=>function Icon(_props:{size?:number}){return <Glyph name={name}/>}
export const Coins=icon('coins'),Gem=icon('gem'),CircleDollarSign=icon('credit'),Crown=icon('dragon'),
Clock=icon('clock'),LogOut=icon('exit'),ArrowRight=icon('arrow'),X=icon('close'),Check=icon('check'),
LockKeyhole=icon('lock'),RefreshCw=icon('refresh'),Gavel=icon('gavel'),ScrollText=icon('trophy'),
Shield=icon('shield'),ShieldCheck=icon('shield')
