import * as T from 'three'
import type { Config } from '../config'
import type { Materials } from './shared'
import { extrusion, Parts, rect } from './dialDetails'
import { balance, balanceAngle } from './movementLayout'

// The movement layout holds the axis from the NH38A drawing. The visible balance
// and escapement below are illustrative, not a dimensional movement model.
export const aperture = { x:balance.x, y:balance.y, r:3.80 }
const tau = Math.PI*2

function disk(r:number,h:number) {
  return new T.CylinderGeometry(r,r,h,64).rotateX(Math.PI/2)
}

const hoopBevel = .02
function hoop(r:number,w:number,h:number) {
  const shape = new T.Shape()
  shape.absarc(0,0,r,0,tau,false)
  const cut = new T.Path()
  cut.absarc(0,0,r-w,0,tau,true)
  shape.holes.push(cut)
  return new T.ExtrudeGeometry(shape,{curveSegments:48,bevelSegments:1,bevelThickness:hoopBevel,bevelSize:hoopBevel,depth:h})
}

// Static occlusion annulus. Vertex alpha darkens the surfaces behind it.
// It blends in the opaque pass, so it stays visible through a transmissive crystal.
function occlusion(inner:number,outer:number,z:number,alpha:(t:number)=>number) {
  const geometry = new T.RingGeometry(inner,outer,96,8)
  const position = geometry.getAttribute('position')
  const colors = new Float32Array(position.count*4)
  for (let i=0;i<position.count;i++) {
    const radius = Math.hypot(position.getX(i),position.getY(i))
    colors[i*4+3] = alpha(T.MathUtils.clamp((radius-inner)/(outer-inner),0,1))
  }
  geometry.setAttribute('color',new T.BufferAttribute(colors,4))
  const material = new T.MeshBasicMaterial({
    vertexColors:true,depthWrite:false,toneMapped:false,
    blending:T.CustomBlending,blendSrc:T.ZeroFactor,blendDst:T.OneMinusSrcAlphaFactor,
    blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor
  })
  const mesh = new T.Mesh(geometry,material)
  mesh.position.z = z
  mesh.renderOrder = 1 // After the opaque movement parts that it darkens.
  return mesh
}

export function createBalance(c:Config,m:Materials,face:T.Shape,details:Parts,root:T.Group) {
  const { x,y,r } = aperture
  const cut = new T.Path()
  cut.absarc(x,y,r,0,tau,true)
  face.holes.push(cut)
  details.add(hoop(r+.23,.24,.12),m.metal(c.indexMetal),x,y,.043)
  details.add(new T.TorusGeometry(r+.24,.035,8,96),m.metal(c.indexMetal,'dark'),x,y,.074)

  const support = new T.Group()
  const rotating = new T.Group()
  const fixed = new Parts()
  const wheel = new Parts()
  const gold = m.metal('Yellow gold','satin')
  const steel = m.metal('Steel','satin')
  const black = m.metal('Steel','dark')
  const ruby = new T.MeshPhysicalMaterial({color:0x960441,metalness:.4,roughness:.21,clearcoat:1})
  fixed.add(disk(3.95,.11),black,0,0,-.825)
  fixed.add(hoop(3.74,.37,.12),steel,0,0,-.742)
  for (let i=0;i<18;i++) {
    const a = i*tau/18
    const x = 3.56*Math.sin(a), y = 3.56*Math.cos(a)
    fixed.add(disk(.107,.06),black,x,y,-.6)
    fixed.add(disk(.072,.052),gold,x,y,-.57)
  }

  // Hairspring suspended below the three arms of the split balance.
  const points:T.Vector3[] = []
  for(let i=0;i<=260;i++) {
    const a = tau*8*i/260, rad = .37+2.15*i/260
    points.push(new T.Vector3(Math.cos(a)*rad,Math.sin(a)*rad,-.627))
  }
  fixed.add(new T.TubeGeometry(new T.CatmullRomCurve3(points),270,.034,5,false),steel)
  // The bevel grows outward, so start inside the shared rim radius.
  wheel.add(hoop(balance.rim-hoopBevel,.27-hoopBevel,.125),gold,0,0,-.54)
  wheel.add(new T.TorusGeometry(3.01,.048,8,96),m.metal('Yellow gold'),0,0,-.404)
  // Polished inner edge separates the satin rim from the dark plate.
  wheel.add(new T.TorusGeometry(2.85,.024,8,96),m.metal('Yellow gold'),0,0,-.408)
  for (let i=0;i<3;i++) {
    const a = tau*i/3
    wheel.add(extrusion(rect(.23,2.83),.105,.026),gold,-1.45*Math.sin(a),1.45*Math.cos(a),-.529,a)
  }
  wheel.add(disk(.48,.145),gold,0,0,-.473)
  fixed.add(disk(.195,.48),steel,0,0,-.407)
  const bridge = new T.Shape()
  bridge.moveTo(-.50,.19)
  bridge.lineTo(-.21,2.50)
  bridge.lineTo(-.76,3.25)
  bridge.lineTo(-.62,3.55)
  bridge.lineTo(.63,3.55)
  bridge.lineTo(.79,3.23)
  bridge.lineTo(.23,2.49)
  bridge.lineTo(.50,.19)
  bridge.closePath()
  fixed.add(extrusion(bridge,.091,.039),steel,0,0,-.269,-.68)
  fixed.add(disk(.64,.15),steel,0,0,-.206)
  fixed.add(new T.TorusGeometry(.37,.082,12,64),m.metal('Yellow gold'),0,0,-.095)
  fixed.add(new T.SphereGeometry(.265,24,16).scale(1,1,.56),ruby,0,0,-.111)
  fixed.add(disk(.35,.092),black,2.01,2.48,-.121)
  fixed.add(disk(.29,.074),m.metal('Steel'),2.01,2.48,-.064)
  fixed.add(new T.BoxGeometry(.54,.072,.022),black,2.01,2.48,-.021,.21)
  // The dial edge shades the outer track. The balance rim shades the plate.
  const dialShade = occlusion(3.15,3.94,-.535,t=>.68*t*t*(3-2*t))
  const rimShade = occlusion(2.56,3.34,-.755,t=>.5*Math.sin(Math.PI*t)**2)
  support.add(dialShade,rimShade)
  fixed.mount(support)
  wheel.mount(rotating)
  support.add(rotating)
  support.position.set(x,y,0)
  root.add(support)
  return (time:number,explode:number)=>{
    rotating.rotation.z = balanceAngle(time)
    support.position.z = -7*explode
    // Dial contact shade fades as the movement separates from the dial.
    dialShade.material.opacity = 1-T.MathUtils.clamp(explode,0,1)
  }
}
