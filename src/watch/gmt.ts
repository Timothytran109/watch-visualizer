import * as T from 'three'
import type {Config} from '../config'
import type {Dims, Materials} from './shared'

// One-piece metal hand spans z=.44...58. Enamel is recessed at z=.46...56 and
// its edges sit inside the frame walls, so no faces are coplanar.
export function createGmtHand(d: Dims, m: Materials, c: Config): T.Group {
  const group = new T.Group()
  group.name = 'gmt-hand'
  const tip = d.dialR*.54, length = tip*.22, half = tip*.11
  const base = tip-length, shaft = .13, hub = .75, bevel = .035

  // Arrow triangle with every edge moved inward by the same distance
  const triangle = (inset:number) => {
    const top = tip-inset*Math.hypot(half,length)/half
    const bottom = base+inset
    const x = half*(top-bottom)/length
    return [new T.Vector2(x,bottom),new T.Vector2(0,top),new T.Vector2(-x,bottom)]
  }

  const outline = new T.Shape()
  outline.moveTo(shaft,base)
  outline.lineTo(half,base)
  outline.lineTo(0,tip)
  outline.lineTo(-half,base)
  outline.lineTo(-shaft,base)
  const angle = Math.asin(shaft/hub)
  outline.absarc(0,0,hub,Math.PI/2+angle,Math.PI/2-angle,false)
  outline.holes.push(new T.Path(triangle(.16)))

  // Negative offset keeps the beveled tip at the exact requested radius
  const frame = new T.ExtrudeGeometry(outline,{
    depth:.08,bevelEnabled:true,bevelThickness:.03,bevelSize:bevel,
    bevelOffset:-bevel,bevelSegments:3,curveSegments:24
  })
  frame.translate(0,0,.47)

  const enamel = new T.ExtrudeGeometry(new T.Shape(triangle(.12)),{depth:.1,bevelEnabled:false})
  enamel.translate(0,0,.46)

  const vermilion = new T.MeshStandardMaterial({color:'#d93a20',roughness:.3,metalness:0})
  group.add(
    new T.Mesh(frame,m.metal(c.handMetal,'polished')),
    new T.Mesh(enamel,vermilion)
  )
  for (const part of group.children) part.castShadow = part.receiveShadow = true
  return group
}
