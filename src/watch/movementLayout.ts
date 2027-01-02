// Illustrative calibre layout in millimetres. Plain data, shared by both sides and the unit tests.
// Watch coordinates put twelve at +Y and the crown side at +X, seen from the dial.
// Rear coordinates are the same plane seen from the back, so X changes sign.

export const plateRadius = 13.7 // 27.40 mm from the TMI NH38A drawing. Independent of the case.
export const toothHeight = .18

/** One physical balance. The axis is the opening center in the NH38A drawing. */
export const balance = { x:-6.827, y:-.558, rim:3.11 }

/** Mirror a point, in either direction between watch and rear coordinates. */
export const mirrored = ({x,y}:{x:number,y:number}) => ({x:-x || 0,y})

/** Balance angle in watch coordinates, and the same turn seen from the back. */
export const balanceAngle = (seconds:number) => Math.sin(seconds*Math.PI*6)*2.32
export const rearBalanceAngle = (seconds:number) => -balanceAngle(seconds)

// Everything below is in rear coordinates.
const axis = mirrored(balance)

/** Going train, ordered from the balance. Radius is at the tooth root.
 *  The phase turns each wheel so its teeth sit in the gaps of the center wheel. */
export const wheels = [
  {x:3.9,y:4.75,r:2.52,teeth:42,phase:.1125},
  {x:-1.1,y:4.4,r:2.28,teeth:39,phase:0},
  {x:-5.4,y:6.2,r:2.15,teeth:37,phase:.0925}
]
export function toothContour(r:number,teeth:number) {
  const profile = [[0,0],[.17,toothHeight],[.48,toothHeight],[.66,0]]
  return Array.from({length:teeth},(_,j)=>profile.map(([s,t]):Seat=>{
    const a = Math.PI*2*(s+j)/teeth
    return [(r+t)*Math.cos(a),(r+t)*Math.sin(a)]
  })).flat()
}

export const rotor = { radius:plateRadius-.72, bevel:.115, clearance:.15 }
/** Inner caseback radius beside the rotor. Small cases need more than their window gives. */
export const rotorBore = (fromWindow:number) =>
  Math.max(fromWindow,rotor.radius+rotor.bevel+rotor.clearance)

/** Largest letter that keeps neighbors apart. Widths are per unit of letter size.
 *  Letters crowd at their inner ends, half a letter closer to the axis. */
export function letterSize(widths:number[],spacing:number,radius:number,largest:number) {
  const room = .96*spacing*(radius-largest/2)
  return Math.min(largest,...widths.slice(1).map((w,i)=>2*room/(w+widths[i])))
}

export const screwRadius = .55
export const screwSeat = screwRadius+.18
export const jewelRadius = .77
type Seat = [x:number,y:number]
/** Arcs [center x, center y, radius, start degree, end degree], joined by straight edges.
 *  An arc runs clockwise when its end is below its start. */
export type Arc = [x:number,y:number,r:number,start:number,end:number]
export interface BridgePlan { outline:Arc[], screws:Seat[], jewels:Seat[] }

const edge = plateRadius-.8
// Keep a constant slot around each wheel. The bridge bevel uses .07 mm of it.
const around = (i:number,start:number,end:number):Arc =>
  [wheels[i].x,wheels[i].y,wheels[i].r+toothHeight+.34,start,end]

export const upperBridge:BridgePlan = {
  outline:[[0,0,edge,36,117],around(2,80,30),around(1,125,62),around(0,130,15)],
  screws:[[8,8],[-3.1,10.8]],
  jewels:[[1.2,9.6]]
}
export const lowerBridge:BridgePlan = {
  outline:[[0,0,edge,146,340],[axis.x,axis.y,balance.rim+.49,-35,-190],
    around(1,300,225),around(2,300,170)],
  screws:[[-11,2.6],[-5.9,-6],[5.7,-6.5]],
  jewels:[[-3.5,-3.6],[3.1,-4.6]]
}
/** The balance cock crosses above the rim. Only its foot reaches the main plate. */
export const balanceCock:BridgePlan = {
  outline:[[0,0,edge,3,28],[6.25,3.76,3,3,-72],[axis.x,axis.y,1.1,128,308],[10.87,-2.16,3,148,73]],
  screws:[[11.1,3.1]],
  jewels:[[axis.x,axis.y]]
}
export const cockFoot:Arc[] = [
  [0,0,edge-.06,3.5,27.5],[6.25,3.76,3.07,3,-25],
  [axis.x,axis.y,balance.rim+.39,52,24],[10.87,-2.16,3.07,101,73]
]

export const bridges = [upperBridge,lowerBridge,balanceCock]
