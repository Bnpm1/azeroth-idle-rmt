import type {Mode} from './core'
import {drawingTime,rhythm,contactHold} from './rhythm'
import actors from './actors.json'
// Authored offsets in combat pixels: gather, release, contact, settle.
// Each quartet uses the same impact clock as the simulation.
type Point=[number,number]
const choreography:Record<number,[Point,Point,Point,Point]>={
  38:[[-6,3],[5,-4],[17,1],[6,2]], // Hogger
  40:[[-2,0],[4,0],[11,0],[3,0]],
  42:[[-6,2],[2,1],[22,-3],[3,1]],
  43:[[-2,0],[-2,0],[6,0],[4,0]],
  46:[[-6,-2],[7,3],[16,0],[5,-5]], // Chen
  47:[[-1,0],[-3,0],[2,0],[-2,0]],
  50:[[0,-1],[-2,-6],[3,-3],[1,-1]],
  51:[[-2,0],[1,0],[7,0],[4,0]],
  54:[[-1,0],[2,0],[8,0],[2,0]],
  55:[[-3,0],[-2,0],[8,0],[5,0]],
  56:[[-6,3],[9,-7],[21,-2],[7,2]],
  57:[[-3,3],[3,-9],[11,3],[6,1]], // Muradin
  59:[[-3,0],[-2,0],[10,0],[5,0]],
  61:[[-1,0],[-2,0],[2,0],[-1,0]],
  62:[[-1,1],[0,-7],[5,-5],[0,-3]],
  63:[[-2,0],[0,0],[5,0],[3,0]],
  64:[[-1,0],[-3,0],[4,0],[0,0]],
  65:[[-3,-2],[6,-11],[21,0],[8,-5]],
  66:[[-3,3],[3,2],[16,-4],[9,1]],
  67:[[-3,0],[3,0],[10,0],[3,0]],
  68:[[0,0],[-2,0],[1,0],[0,0]],
  69:[[-1,0],[1,0],[7,0],[3,0]],
  70:[[-3,0],[0,0],[11,0],[6,0]],
  71:[[-2,0],[-1,0],[4,0],[2,0]], // Thrall
  72:[[-2,0],[4,0],[10,0],[4,0]],
  73:[[0,0],[-1,0],[2,0],[1,0]],
  74:[[-2,0],[-4,0],[1,0],[-2,0]],
  75:[[-2,0],[1,0],[6,0],[4,0]],
  76:[[-1,0],[-2,0],[1,0],[-1,0]],
  77:[[0,0],[-2,0],[3,0],[1,0]], // Jaina
  78:[[-1,0],[-1,0],[3,0],[0,0]],
  79:[[0,-2],[1,-8],[4,-5],[2,-2]],
  80:[[-1,0],[-2,0],[7,0],[5,0]], // Arthas
  81:[[0,-3],[-3,-9],[4,-6],[1,-4]],
  82:[[-4,3],[-1,-8],[10,3],[5,2]],
  83:[[-1,0],[2,0],[8,0],[5,0]],
  84:[[-3,-2],[-6,-6],[7,-4],[0,-2]],
  85:[[-6,2],[5,-13],[22,-1],[8,-6]], // Illidan
  86:[[-1,0],[-3,0],[3,0],[-1,0]],
  87:[[-1,-2],[2,-8],[8,-5],[2,-3]],
  88:[[-5,-2],[3,-9],[18,2],[10,-2]],
  89:[[-3,-3],[5,-12],[16,-3],[7,-6]],
  90:[[0,2],[-3,1],[6,-5],[3,-2]],
  91:[[-1,-3],[-4,-10],[7,-7],[4,-4]]
}
// Grounded drawings carry the crouch in the cel. Only aerial moves
// and lunges use vertical displacement of the whole figure.
const solos=Object.fromEntries(Object.entries(choreography).map(([id,moves])=>[id,[[0,0],...moves,[0,0]]]))

// Displacements from the planted foot, sampled at anticipation, release,
// contact and recovery. Positive x always points toward the opponent.
const paths={
  thrust:[[0,0],[-4,1],[5,0],[17,-2],[7,0],[0,0]],
  crush:[[0,0],[-3,2],[2,-6],[12,2],[4,1],[0,0]],
  pounce:[[0,0],[-5,2],[7,-5],[19,-3],[9,1],[0,0]],
  volley:[[0,0],[-2,0],[-5,-1],[1,0],[-3,0],[0,0]],
  channel:[[0,0],[0,1],[-1,-3],[4,-4],[1,-2],[0,0]],
  hover:[[0,0],[-2,-2],[-3,-7],[5,-6],[2,-2],[0,0]],
  roll:[[0,0],[-5,-1],[5,2],[15,0],[6,-3],[0,0]],
  dive:[[0,0],[-4,-3],[4,-10],[20,-1],[10,-4],[0,0]],
  cleave:[[0,0],[-4,0],[-2,-3],[14,1],[6,1],[0,0]]
}
type Gesture=keyof typeof paths
const styles:Record<number,Gesture>={
  38:'pounce',40:'thrust',42:'pounce',45:'pounce',46:'roll',47:'volley',
  55:'cleave',56:'pounce',57:'crush',59:'cleave',63:'crush',65:'dive',66:'pounce',
  68:'volley',69:'crush',70:'cleave',71:'channel',72:'thrust',73:'channel',74:'volley',
  75:'crush',76:'volley',77:'hover',78:'channel',79:'hover',80:'cleave',81:'hover',
  82:'crush',83:'crush',84:'hover',85:'dive',86:'channel',87:'hover',88:'dive',
  89:'dive',90:'channel',91:'hover'
}
export function gesture(id:number):Gesture{
  const rig=(actors as Record<string,{cast:boolean,size:number}>)[id]
  return styles[id]??(rig.cast?'channel':rig.size===32?'pounce':rig.size>=64?'cleave':'thrust')
}
export function cadence(id:number){
  return rhythm(id)?.[0]??132+((id+1)*23)%62
}
const standard=[0,.28,.59,1,1.26,1.65]
const individual=[0,.28,.66,1,1.26,1.65]
const timing:Partial<Record<Gesture,number[]>>={
  crush:[0,.21,.68,1,1.34,1.65],cleave:[0,.34,.7,1,1.34,1.65],
  volley:[0,.25,.74,1,1.14,1.65],roll:[0,.19,.51,1,1.27,1.65],
  dive:[0,.21,.55,1,1.18,1.65],pounce:[0,.36,.57,1,1.17,1.65]
}
export function pose(id:number,t:number,enemy=false,mode:Mode="Completo",span=660){
  const path=solos[id]??paths[gesture(id)]
  const knots=solos[id]?individual:timing[gesture(id)]??standard
  t=drawingTime(id,t)
  if(t>1&&rhythm(id)){
    // Ease out of the planted impact before returning to the resting stance.
    const pause=contactHold(id,mode,span)
    t=1+Math.max(0,t-1-pause)*.65/(.65-pause)
  }
  let k=0
  while(k<4&&t>knots[k+1])k++
  const fraction=Math.max(0,Math.min(1,(t-knots[k])/(knots[k+1]-knots[k])))
  // Accelerate into contact, release the recoil slowly back to rest.
  const f=k===2?fraction*fraction:fraction*fraction*(3-2*fraction)
  const sample=(axis:number)=>Math.round(path[k][axis]+(path[k+1][axis]-path[k][axis])*f)
  return {x:sample(0)*(enemy?-1:1),y:sample(1)}
}
export function idleLift(id:number,time:number){
  const hover=gesture(id)==='hover'
  const angle=time/(cadence(id)*3)+id*1.7
  return hover?Math.round(-2+2*Math.sin(angle)):0
}
