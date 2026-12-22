import * as T from 'three'
import type { Config } from '../config'
import type { Assembly, Dims, Materials } from './shared'
import { createHands } from './hands'
import { createMarkers } from './markers'
import { createBalance } from './openHeart'
import { calendar } from './calendar'
import { Parts, extrusion } from './dialDetails'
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
  if (c.movement !== 'NH38') calendar(c,d.dialR*.765,m,face,details,disks)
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
