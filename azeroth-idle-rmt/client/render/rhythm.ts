// Individual timing in thousandths of the windup. Only the preparation and
// recovery vary. All 44 tracks cross contact at 1, on the authoritative beat.
type Rhythm=[breathMs:number,gather:number,release:number,hold:number,recoil:number]
const tracks:Record<number,Rhythm>={
  38:[127,312,518,112,7],40:[145,243,603,95,5],42:[122,280,555,100,6],
  43:[174,333,695,163,4],46:[168,189,489,134,5],47:[133,238,773,93,7],
  50:[190,321,702,122,4],51:[154,276,645,139,5],
  54:[164,295,616,142,4],55:[189,352,725,170,3],56:[135,318,577,119,6],
  57:[161,207,686,164,3],59:[181,346,734,167,4],61:[176,247,637,125,5],
  62:[185,279,702,124,5],63:[195,258,743,176,3],64:[146,225,633,105,6],
  65:[127,212,509,106,6],66:[183,351,643,158,3],67:[151,272,561,103,6],
  68:[159,248,789,101,5],69:[178,246,653,155,4],70:[153,267,691,166,4],
  71:[170,318,668,152,4],72:[136,227,574,111,5],73:[174,343,685,137,5],
  74:[148,191,797,94,6],75:[192,287,736,172,3],76:[182,271,751,112,5],
  77:[180,291,651,138,5],78:[172,314,697,132,5],79:[202,340,687,162,4],
  80:[208,357,759,181,3],81:[192,243,629,146,5],82:[198,237,773,182,3],
  83:[184,298,717,174,3],84:[201,313,678,151,4],85:[121,211,561,107,6],
  86:[176,370,720,141,5],87:[190,269,644,134,5],88:[205,306,624,182,3],
  89:[183,201,531,147,4],90:[212,392,696,168,2],91:[206,268,687,149,4]
}
export const rhythm=(id:number):Rhythm|undefined=>tracks[id]

// Canonical drawing time, shared by poses and spell trails. Piecewise linear
// interpolation keeps keys ordered, even if the physical display skips a frame.
export function drawingTime(id:number,t:number){
  const r=tracks[id]
  if(!r||t<=0||t>=1)return t
  const a=r[1]/1000,b=r[2]/1000
  if(t<a)return .28*t/a
  if(t<b)return .28+.38*(t-a)/(b-a)
  return .66+.34*(t-b)/(1-b)
}

// A contact must survive at least one display interval, even at maximum
// haste. Both the sprite and the world-space pivot release on this beat.
export function contactHold(id:number,mode:import('./core').Mode,span:number){
  const fps=mode==='Econômico'?15:mode==='Compacto'?30:60
  const minimum=span<=500?1000/fps/span+.01:mode==='Econômico'?.33:mode==='Compacto'?.17:.09
  return Math.max(minimum,(rhythm(id)?.[3]??120)/1000)
}

// Invert the first two segments of drawingTime for the two launch cues.
// Bias toward the newly exposed cel when the cue is exactly on a boundary.
export function releasePhase(id:number,release:.25|.44){
  const r=tracks[id]
  if(!r)return release
  const a=r[1]/1000,b=r[2]/1000
  const t=release<.28?a*release/.28:a+(b-a)*(release-.28)/.38
  return t+Number.EPSILON
}

// Relative exposure of the two recoil drawings (13 and 14). A larger
// percentage lets the elbow stay extended before the guard closes.
// Keep the impact hold and the time allocated to the final stance separate.
const extension:Record<number,number>={
  // Claw swipe, crossed sabres, dagger thrust, axes, palm strike, wrench.
  38:43,40:39,42:36,43:61,46:56,47:54,
  50:46,51:60,54:42,55:52,56:57,57:64,59:59,61:41,
  62:44,63:63,64:55,65:45,66:58,67:40,68:38,69:59,
  70:62,71:60,72:47,73:53,74:37,75:64,76:43,77:49,
  78:54,79:57,80:61,81:46,82:62,83:56,84:48,85:39,
  86:44,87:55,88:58,89:45,90:63,91:42
}

export function recoilFrame(id:number,elapsed:number,budget:number,interval:number){
  // At high haste spend only the spare time on individual phrasing.
  // When two refreshes won't fit, divide the available time evenly.
  const reserved=Math.min(interval,budget/2)
  const boundary=reserved+(budget-2*reserved)*(extension[id]??50)/100
  return elapsed<boundary?13:14
}
