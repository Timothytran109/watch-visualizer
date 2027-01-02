import type * as THREE from 'three'
import type {Metal, Config} from '../config'
// Millimetres. X right, Y points to 12, Z toward viewer. Dial face Z=0.
// Bezel seat z=1, top z=2.9; crystal underside z=2.2, top z=3.35.
// Middle case z=-5..1. Caseback z=-5..-7.8. Lug tips z=-7.7..-2.9.
export function dimensions(c:Config) {
  const r = c.size/2, lugY = r+4, pinY = r+2.1
  return {
    r, dialR:r-3.85, // visible radius at dial surface. Rehaut slopes outward to dialR+0.7
    crystalR:r-3.05, lugWidth:c.size < 40 ? 20 : 21, lugY,
    pinY, pinZ:-3.1-lugDrop(pinY,lugY)
  }
}
// The case arches toward the wrist from 12 to 6. This is how far a point at
// height y drops, so the lug tips end level with the caseback.
export const lugDrop = (y:number,lugY:number) => 2.3*(y/lugY)**3
export type Dims = ReturnType<typeof dimensions>
export interface Materials {
  metal:(type:Metal,finish?:'polished'|'brushed'|'satin'|'dark')=>THREE.MeshStandardMaterial
}
export interface Assembly {
  root: THREE.Group
  update?:(seconds:number,night:number,explode:number,elapsed:number)=>void
}
// seconds = displayed seconds since midnight, night & explode = 0..1, elapsed = animation seconds
