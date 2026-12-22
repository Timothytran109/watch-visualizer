import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import type { Pigment } from '../config'

export const pigment:Record<Pigment,string> = {
  Blue:'#cee7ed', Green:'#daefc9', Yellow:'#ffe447', 'Vintage cream':'#ffd479',
}
const light:Record<Pigment,string> = {
  Blue:'#0386ff', Green:'#0fff69', Yellow:'#eaff09', 'Vintage cream':'#ff9c30',
}

export function lume(day:Pigment, night:Pigment) {
  const material = new T.MeshStandardMaterial({
    color:pigment[day], emissive:light[night], emissiveIntensity:0, roughness:0.7,
  })
  // Soft additive spill around luminous inserts. Keep depth testing active
  // so the effect stays attached to the dial when looking through the case.
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 128
  const ctx = canvas.getContext('2d')!
  const grad = ctx.createRadialGradient(64,64,0,64,64,64)
  grad.addColorStop(0,'white')
  grad.addColorStop(0.23,'rgba(255,255,255,0.55)')
  grad.addColorStop(0.64,'rgba(255,255,255,0.12)')
  grad.addColorStop(1,'rgba(255,255,255,0)')
  ctx.fillStyle = grad
  ctx.fillRect(0,0,128,128)
  const spill = new T.MeshBasicMaterial({
    map:new T.CanvasTexture(canvas), color:light[night], transparent:true, opacity:0,
    depthWrite:false, blending:T.AdditiveBlending,
  })
  function illuminate(strength:number) {
    material.emissiveIntensity = 1.15*strength
    spill.opacity = 0.52*strength
    spill.visible = strength > 0.001
  }
  return { material, spill, illuminate }
}

export function extrusion(shape:T.Shape,depth:number,bevel:number) {
  return new T.ExtrudeGeometry(shape, {
    curveSegments:28, steps:1, depth, bevelEnabled:bevel>0, bevelSize:bevel, bevelThickness:bevel, bevelSegments:1,
  })
}

export function rect(w:number,h:number) {
  const s = new T.Shape()
  s.moveTo(-w/2,-h/2)
  s.lineTo(w/2,-h/2)
  s.lineTo(w/2,h/2)
  s.lineTo(-w/2,h/2)
  s.closePath()
  return s
}

// Batch dial parts by material, preserving independent groups for the hands.
export class Parts {
  private batches = new Map<T.Material,T.BufferGeometry[]>()
  add(g:T.BufferGeometry,material:T.Material,x=0,y=0,z=0,angle=0) {
    if (!this.batches.has(material)) this.batches.set(material,[])
    const geo = g.index ? g.toNonIndexed() : g
    if (geo !== g) g.dispose()
    geo.rotateZ(angle)
    geo.translate(x,y,z)
    this.batches.get(material)!.push(geo)
  }
  mount(root:T.Group) {
    for (const [material,geos] of this.batches) {
      const mesh = new T.Mesh(mergeGeometries(geos),material)
      mesh.castShadow = !material.transparent
      mesh.receiveShadow = true
      root.add(mesh)
      geos.forEach(g=>g.dispose())
    }
    this.batches.clear()
  }
}

// Diamond-cut frame. Multiple planes create alternating dark and bright
// reflections even at a straight-on viewing angle.
export function facetFrame(w:number,h:number,openingW:number,openingH:number,height:number) {
  const corners = (w:number,h:number,z:number)=>[
    [-w/2,-h/2,z*height],[w/2,-h/2,z*height],[w/2,h/2,z*height],[-w/2,h/2,z*height],
  ]
  const levels = [
    corners(w-.028,h-.028,0),
    corners(w,h,.62),
    corners(w-.115,h-.116,.87),
    corners(w-.248,h-.28,1),
    corners(openingW+.08,openingH+.09,.95),
    corners(openingW,openingH,.81),
    corners(openingW,openingH,0),
  ]
  const positions:number[] = []
  for(let i=1;i<levels.length;i++) {
    const a=levels[i-1], b=levels[i]
    for(let j=0;j<4;j++) {
      const k=(j+1)%4
      positions.push(...a[j],...a[k],...b[k],...a[j],...b[k],...b[j])
    }
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  geometry.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(positions.length/3*2),2))
  geometry.computeVertexNormals()
  return geometry
}
