import * as T from 'three'
import type { Config } from '../config'
import type { Materials } from './shared'
import { extrusion, Parts, rect } from './dialDetails'

// Reference center in millimeters from the NH38A drawing. The visible balance
// and escapement below are illustrative, not a dimensional movement model.
export const aperture = { x:-6.827, y:-.558, r:3.80 }
const tau = Math.PI*2

function disk(r:number,h:number) {
  return new T.CylinderGeometry(r,r,h,64).rotateX(Math.PI/2)
}

function hoop(r:number,w:number,h:number) {
  const shape = new T.Shape()
  shape.absarc(0,0,r,0,tau,false)
  const cut = new T.Path()
  cut.absarc(0,0,r-w,0,tau,true)
  shape.holes.push(cut)
  return new T.ExtrudeGeometry(shape,{curveSegments:48,bevelSegments:1,bevelThickness:.02,bevelSize:.02,depth:h})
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
  wheel.add(hoop(3.11,.27,.125),gold,0,0,-.54)
  wheel.add(new T.TorusGeometry(3.01,.048,8,96),m.metal('Yellow gold'),0,0,-.404)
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
  fixed.add(new T.TorusGeometry(.37,.082,8,42),gold,0,0,-.095)
  fixed.add(new T.SphereGeometry(.265,24,16).scale(1,1,.56),ruby,0,0,-.111)
  fixed.add(disk(.35,.092),black,2.01,2.48,-.121)
  fixed.add(disk(.29,.074),m.metal('Steel'),2.01,2.48,-.064)
  fixed.add(new T.BoxGeometry(.54,.072,.022),black,2.01,2.48,-.021,.21)
  fixed.mount(support)
  wheel.mount(rotating)
  support.add(rotating)
  support.position.set(x,y,0)
  root.add(support)
  return (time:number,explode:number)=>{
    rotating.rotation.z = Math.sin(time*3*tau)*2.32
    support.position.z = -7*explode
  }
}
