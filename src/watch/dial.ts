import * as T from 'three'
import { hasDate, type Config } from '../config'
import type { Assembly, Dims, Materials } from './shared'
import { createHands } from './hands'
import { createMarkers } from './markers'
import { createBalance } from './openHeart'
import { calendar } from './calendar'
import { Parts, extrusion, rect } from './dialDetails'
import { dialPrint } from './dialPrint'
import { dialMaterial } from './dialShader'

function emblem(parts:Parts,material:T.Material,base:T.Material,scale:number) {
  function chevron(width:number,height:number,thickness:number,y:number) {
    const mark = new T.Shape()
    mark.moveTo(-width/2,height)
    mark.lineTo(0,0)
    mark.lineTo(width/2,height)
    mark.lineTo(width/2-thickness,height)
    mark.lineTo(0,thickness*1.36)
    mark.lineTo(-width/2+thickness,height)
    mark.closePath()
    parts.add(extrusion(mark,.019,.055).scale(scale,scale,1),base,0,y*scale,.014)
    parts.add(extrusion(mark,.085,.025).scale(scale,scale,1),material,0,y*scale,.04)
  }
  chevron(2.33,1.58,.216,6.49)
  chevron(1.19,.86,.181,7.24)
}

// Skeleton candidates as x, y and radius on a 14.15 mm dial. All stay inboard of
// the markers and clear of the lettering, emblem and GMT scale. Earlier entries win.
const apertures = [
  [4.25,2.3,1.85],[4.25,-2.3,1.85],[-4.25,2.3,1.85],[-4.25,-2.3,1.85],
  [2.7,2.8,1.3],[2.7,-2.8,1.3],[-2.7,2.8,1.3],[-2.7,-2.8,1.3],
  [0,2.9,1.1],[0,-2.9,1.1],
  [0,-7.15,.7],[2.1,-6.85,.7],[-2.1,-6.85,.7],[2.6,6.7,.7],[-2.6,6.7,.7],
] as const

// Distance from a point to the outline of a hole, or zero inside the hole.
function clearance(x:number,y:number,hole:T.Path) {
  const points = hole.getPoints(24)
  let nearest = Infinity, inside = false
  for(let i=0,j=points.length-1;i<points.length;j=i++) {
    const a = points[j], b = points[i]
    const dx = b.x-a.x, dy = b.y-a.y
    const t = T.MathUtils.clamp(((x-a.x)*dx+(y-a.y)*dy)/((dx*dx+dy*dy)||1),0,1)
    nearest = Math.min(nearest,Math.hypot(x-a.x-t*dx,y-a.y-t*dy))
    if((a.y>y)!==(b.y>y) && x<a.x+(y-a.y)*dx/dy) inside = !inside
  }
  return inside ? 0 : nearest
}

function gear(radius:number) {
  const wheel = new T.Shape()
  const teeth = Math.max(14,Math.round(radius*22))
  for(let i=0;i<teeth*4;i++) {
    const a = i*Math.PI/(teeth*2)
    const d = i%4<2 ? radius : radius*.9
    if(i===0) wheel.moveTo(d,0)
    else wheel.lineTo(d*Math.cos(a),d*Math.sin(a))
  }
  wheel.closePath()
  for(let i=0;i<5;i++) {
    const start = i*Math.PI*.4+.16, end = (i+1)*Math.PI*.4-.16
    const opening = new T.Path()
    opening.absarc(0,0,radius*.74,start,end,false)
    opening.absarc(0,0,radius*.32,end,start,true)
    opening.closePath()
    wheel.holes.push(opening)
  }
  return extrusion(wheel,.1,0)
}

// Call after the balance and calendar cut the face, so their openings are avoided.
// The illustrative wheels sit within the plate thickness and cannot touch the
// calendar disks behind the dial or the hands in front of it.
function skeletonize(c:Config,parts:Parts,face:T.Shape,m:Materials,scale:number) {
  const existing = [...face.holes]
  const cuts:{x:number,y:number,radius:number}[] = []
  const ruby = new T.MeshStandardMaterial({color:'#a3123c',roughness:.18})
  const steel = m.metal('Steel','satin'), gold = m.metal('Yellow gold','brushed')
  for(const [px,py,limit] of apertures) {
    const x = px*scale, y = py*scale
    let radius = limit*scale
    for(const hole of existing) radius = Math.min(radius,clearance(x,y,hole)-.6)
    for(const cut of cuts) radius = Math.min(radius,Math.hypot(x-cut.x,y-cut.y)-cut.radius-.3)
    if(radius < limit*scale*.75) continue
    cuts.push({x,y,radius})
    const hole = new T.Path()
    hole.absarc(x,y,radius,0,Math.PI*2,true)
    face.holes.push(hole)
    const rim = new T.Shape()
    rim.absarc(0,0,radius+.11,0,Math.PI*2,false)
    const inner = new T.Path()
    inner.absarc(0,0,radius,0,Math.PI*2,true)
    rim.holes.push(inner)
    parts.add(extrusion(rim,.03,0),m.metal(c.indexMetal),x,y,0)
    // The bridge ends enter the plate and support the wheel.
    parts.add(extrusion(rect(radius*2+.08,radius*.34),.09,0),steel,x,y,-.32,Math.atan2(y,x))
    parts.add(gear(radius*.91),gold,x,y,-.21)
    parts.add(new T.CylinderGeometry(radius*.23,radius*.23,.11,24).rotateX(Math.PI/2),steel,x,y,-.135)
    parts.add(new T.CylinderGeometry(radius*.15,radius*.15,.14,20).rotateX(Math.PI/2),ruby,x,y,-.12)
  }
}

function blank(c:Config,face:T.Shape,r:number,m:Materials) {
  const plate = new T.ExtrudeGeometry(face,{depth:.33,bevelEnabled:false,curveSegments:96})
  plate.translate(0,0,-.33)
  // ExtrudeGeometry puts the rear and front triangles in the same group.
  // Assign only the positive-Z cap to the printed metal material.
  const frontCount = plate.groups[0].count/2
  const {position,uv} = plate.attributes
  plate.clearGroups()
  plate.addGroup(0,frontCount,1)
  plate.addGroup(frontCount,frontCount,0)
  plate.addGroup(frontCount*2,position.count-2*frontCount,1)
  for(let i=frontCount;i<frontCount*2;i++) {
    uv.setXY(i,.5+position.getX(i)/(r*2),.5+position.getY(i)/(r*2))
  }
  const mesh = new T.Mesh(plate,[dialMaterial(c,dialPrint(c,r)),m.metal(c.indexMetal,'dark')])
  mesh.receiveShadow = true
  mesh.castShadow = true
  return mesh
}

export function createDial(c:Config,d:Dims,m:Materials):Assembly {
  const root = new T.Group()
  const dial = new T.Group()
  const disks = new T.Group()
  const hands = createHands(c,d,m)
  const details = new Parts()
  const face = new T.Shape()
  const r = d.dialR+.08
  face.absarc(0,0,r,0,Math.PI*2,false)
  const pivot = new T.Path()
  pivot.absarc(0,0,.33,0,Math.PI*2,true)
  face.holes.push(pivot)
  const balance = c.movement==='NH38' && c.openHeart
    ? createBalance(c,m,face,details,root) : undefined
  if (hasDate(c)) calendar(c,d.dialR*.765,m,face,details,disks)
  if (c.finish==='Skeleton') skeletonize(c,details,face,m,d.dialR/14.15)
  if (c.branding) emblem(details,m.metal(c.indexMetal),m.metal(c.indexMetal,'dark'),d.dialR/14.15)
  details.mount(dial)
  const illuminate = createMarkers(c,d,m,dial)
  dial.add(blank(c,face,r,m))
  root.add(dial,disks,hands.root)
  return {
    root,
    update(seconds,night,explode,elapsed) {
      const strength = c.lume*night*night
      dial.position.z = 3*explode
      disks.position.z = 0.3*explode
      hands.update(seconds,strength,explode)
      illuminate(strength)
      balance?.(elapsed,explode)
    },
  }
}
