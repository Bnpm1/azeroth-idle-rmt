/** Original stepped wings and hourglass. No imported textures or external artwork. */
export function Regalia(){
  return <svg className="regalia" viewBox="0 0 172 32" aria-hidden="true" shapeRendering="crispEdges">
    {[false,true].map(mirror=><g key={String(mirror)} transform={mirror?'translate(172 0) scale(-1 1)':undefined}>
      <path fill="#40261d" d="M0 10h43V3h13v3h12v3h11v18H65v-4H55v-5H45v-5H0z"/>
      <path fill="#dd923f" d="M0 10h48V5h8v2h11v3h11v13H66v-3H56v-4H46v-4H0z"/>
      <path fill="#ffe19a" d="M6 10h40V5h9v2h10v2h10v3H62v-2h-9V8h-4v3H6zM53 13h11v2h11v2H63v-2H53zM64 19h11v2h-9z"/>
      <path fill="#99512d" d="M21 9h4v4h-4zm10-1h6v6h-6z"/>
      <path fill="#ffdb76" d="M22 9h2v2h-2zm10 0h4v3h-4z"/>
    </g>)}
    <path fill="#ffeaa4" d="M82 0h8v3h5v4h5v15h-5v4h-5v4h-8v-4h-5v-4h-5V7h5V3h5z"/>
    <path fill="#98552b" d="M81 4h10v2h4v3h4v12h-5v4h-5v4h-6v-4h-5v-4h-5V9h4V6h4z"/>
    <path fill="#111c36" d="M80 6h12v3h4v10h-4v4h-4v3h-4v-3h-4v-4h-4V9h4z"/>
    <path fill="var(--aura,#86eaff)" d="M81 8h10v3h-2v2h-2v3h2v2h2v3H81v-3h2v-2h2v-3h-2v-2h-2z"/>
    <path fill="#fffbd8" d="M81 8h10v1H81zm4 8h2v3h-2z"/>
  </svg>
}
