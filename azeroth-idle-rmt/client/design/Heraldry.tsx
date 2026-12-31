// Stepped enamel and gold ornaments. No additional portrait assets.
export function Diadem(){
  return <svg className="diadem" aria-hidden="true" viewBox="0 0 160 50" shapeRendering="crispEdges">
    {[0,1].map(i=><g key={i} transform={i?'translate(160 0) scale(-1 1)':undefined}>
      <path fill="#8e542e" d="M0 20h42v-4h12V9h9v5h6v5h11v28H65v-7H49v-4H38v-4h17v-4H30v-4H0z"/>
      <path fill="#ffdf86" d="M2 20h41v-3h10v3h7v4H35v-2H2zm38 6h21v4H45zm12 7h14v3H55z"/>
      <path fill="#e7993d" d="M54 10h5v5h6v6h9v14H62z"/>
      <path fill="#fff2b8" d="M54 9h5v5h-5zm8 28h18v4H62zm4 6h14v2H66z"/>
      <path fill="#8f79db" d="M17 16h5v5h-5zm16 12h3v3h-3z"/>
    </g>)}
    <path fill="#ffc965" d="M80 0l13 21-13 16-13-16z"/>
    <path fill="#592d85" d="M80 6l9 15-9 12-9-12z"/>
    <path fill="#b876ff" d="M80 6v26l-9-11z"/>
    <path fill="#ffe2ff" d="M80 9v12h-6z"/>
  </svg>
}

const marks:Record<string,string>={
  chest:'M3 9h2V6h14v3h2v11H3zm2 1v3h5v-2h4v2h5v-3zm6 4v3h2v-3z',
  pet:'M2 9h4v5H2zm5-5h4v6H7zm6 0h4v6h-4zm5 5h4v5h-4zM9 12h6v2h2v2h2v5h-5v-1h-4v1H5v-5h2v-2h2z',
  mount:'M5 21v-6h3v-3h3V9l-4 3H2V8l7-4V1l5 3h4v3h2v4h2v10zM9 6v2h2V6z',
  title:'M2 5l6 5 4-8 4 8 6-5-3 12H5zm3 14h14v2H5z',
  boost:'M3 11l9-9 9 9h-5v6H8v-6zm5 8h8v3H8z'
}
export function Prize({kind}:{kind:string}){
  return <svg className="prize" viewBox="0 0 24 24" shapeRendering="crispEdges" aria-hidden="true">
    <path fill="currentColor" fillRule="evenodd" d={marks[kind]}/>
  </svg>
}

// Matching corner clasps with the selected region's enamel.
export function GateClasp(){
  return <svg className="gateClasp" viewBox="0 0 200 34" aria-hidden="true" shapeRendering="crispEdges">
    {[0,1].map(i=><g key={i} transform={i?'translate(200 0) scale(-1 1)':undefined}>
      <path fill="#382331" d="M0 34V7h6V1h48v4h23v4h23v6H60v-4H19v6h-6v8H8v9Z"/>
      <path fill="#b67d40" d="M1 31V9h6V2h43v3H17v5h42v2H17v3h-6v8H6v8Zm51-25h22v3H52zm24 4h15v2H76z"/>
      <path fill="#ffe9a6" d="M2 24V11h3v13zm7-21h35v2H9zm11 5h11v1H20zm19 0h9v1h-9z"/>
      <path fill="#121c36" d="M5 11l7-7 7 7-7 7Z"/>
      <path fill="var(--aura)" d="M8 11l4-4 4 4-4 4Z"/>
      <path fill="#fff6ce" d="M11 8h2v3h-2zM64 4h3v3h-3z"/>
    </g>)}
  </svg>
}
