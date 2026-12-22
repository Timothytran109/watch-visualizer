import * as T from 'three'
import { weekdays, type Config } from '../config'
import type { Materials } from './shared'
import { extrusion, Parts, rect, ring } from './dialDetails'
import { printedTexture } from './dialShader'

const tau = Math.PI*2
const dateWidth = 2.70
const dayWidth = 3.24
const height = 1.90

// A printed ring under a through-cut aperture. Changing the date rotates the
// wheel, keeping the rest of the numerals visible in an exploded inspection.
function wheel(r:number,day:boolean,selected:number,m:Materials) {
  const width = day ? dayWidth-.04 : dateWidth+.015
  const inner = r-width/2, outer = r+width/2
  const labels = day ? weekdays : Array.from({length:31},(_,i)=>String(i+1))
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 1024
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = '#fffdf6'
  ctx.fillRect(0,0,1024,1024)
  ctx.translate(512,512)
  const scale = 512/outer
  ctx.font = '600 '+Math.round(scale*(day ? 1.15 : 1.56))+'px Arial, sans-serif'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  for (const label of labels) {
    ctx.fillStyle = label === 'SUN' ? '#8e1416' : '#19181a'
    ctx.fillText(label,r*scale,.052*scale,(day?dayWidth*.86:dateWidth*.80)*scale)
    ctx.rotate(tau/labels.length)
  }
  const wheel = new T.Group()
  const surface = new T.Mesh(new T.RingGeometry(inner,outer,160),new T.MeshStandardMaterial({
    map:printedTexture(canvas), roughness:.82,
  }))
  surface.receiveShadow = true
  wheel.rotation.z = tau*selected/labels.length
  const shape = new T.Shape()
  shape.absarc(0,0,outer,0,tau,false)
  const hole = new T.Path()
  hole.absarc(0,0,inner,0,tau,true)
  shape.holes.push(hole)
  const support = new T.Mesh(new T.ExtrudeGeometry(shape,{curveSegments:80,depth:.15,bevelEnabled:false}),m.metal('Steel','satin'))
  support.position.z = -.173
  wheel.add(surface,support)
  wheel.position.z = -.388
  return wheel
}

export function calendar(c:Config,x:number,m:Materials,face:T.Shape,details:Parts,root:T.Group) {
  const day = c.movement === 'NH36'
  const offset = day ? dayWidth/2 : 0
  const w = dateWidth+2*offset
  const aperture = rect(w,height)
  const path = new T.Path(aperture.getPoints().map(p=>new T.Vector2(p.x+x-offset,p.y)))
  face.holes.push(path)
  const metal = m.metal(c.indexMetal)
  details.add(extrusion(ring(w+.46,height+.46,w,height),.104,.056),metal,x-offset,0,.071)
  if(day) {
    details.add(extrusion(rect(.088,height+.10),.085,.02),metal,x-dateWidth/2,0,.061)
    root.add(wheel(x-(dateWidth+dayWidth)/2,true,weekdays.indexOf(c.weekday),m))
  }
  root.add(wheel(x,false,c.date-1,m))
}
