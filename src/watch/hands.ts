import * as T from 'three'
import { createGmtHand } from './gmt'
import { gmtAngle, type Config } from '../config'
import type { Dims, Materials } from './shared'
import { Parts, extrusion, lume } from './dialDetails'

type Section = [y:number, halfWidth:number, luminousHalfWidth:number]
type Face = [number,number,number]

// Fold each arm around a longitudinal ridge with a milled recess for the
// pigment. Separate triangles preserve the contrasting polished facets.
function polishedArm(parts:Parts, sections:Section[], metal:T.Material, paint:T.Material, edge:T.Material) {
  const body:number[] = []
  const border = new T.Shape()
  for(const [i,[y,w]] of sections.entries()) {
    if (!i) border.moveTo(-w-.06,y)
    else border.lineTo(-w-.06,y)
  }
  for(const [y,w] of [...sections].reverse()) border.lineTo(w+.06,y)
  border.closePath()
  parts.add(extrusion(border,.035,.01),edge,0,0,-.045)
  const pigment:number[] = []
  function section([y,w,l]:Section):Face[] {
    const edge = Math.min(0.055,(w-l)*0.36)
    const shoulder = Math.min(0.14,0.07+w*0.13)
    const ridge = Math.min(0.22,shoulder+(w-l)*0.17)
    const recess = l ? ridge-0.024 : ridge
    return [
      [-w, y, 0], [-w, y, 0.065], [-w+edge,y,shoulder], [-l, y, ridge],
      [-l, y, recess], [l, y, recess], [l, y, ridge],
      [w-edge,y,shoulder], [w, y, 0.065], [w, y, 0], [-w,y,0],
    ]
  }
  const rows = sections.map(section)
  for(let i=1;i<rows.length;i++) {
    const a = rows[i-1], b = rows[i]
    for(let j=0;j<a.length-1;j++) {
      const data = j === 4 ? pigment : body
      data.push(...a[j],...a[j+1],...b[j+1],...a[j],...b[j+1],...b[j])
    }
  }
  function caps(row:Face[],reverse:boolean) {
    const center:Face = [0,row[0][1],0.04]
    for (let i=0;i<row.length-1;i++) {
      const a = row[i], b = row[i+1]
      body.push(...center,...(reverse ? a : b),...(reverse ? b : a))
    }
  }
  caps(rows[0],false)
  caps(rows[rows.length-1],true)
  for(const [data,material] of [[body,metal],[pigment,paint]] as const) {
    const g = new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(data,3))
    g.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(data.length/3*2),2))
    g.computeVertexNormals()
    parts.add(g,material)
  }
}

function profiles(style:Config['hands'],L:number,isHour:boolean):Section[] {
  const w = isHour ? 0.67 : 0.486
  switch (style) {
    case 'Dauphine': return [
      [-1.36,0.02,0],[-0.18,w*1.22,0],[0.96,w*1.31,0],
      [1.13,w*1.28,w*0.58],[L*0.76,w*0.41,0.065],[L*0.79,w*0.35,0],[L,0.012,0],
    ]
    case 'Baton': return [
      [-0.86,w*0.55,0],[0,w*0.83,0],[1.04,w*0.83,0],[1.06,w*0.83,w*0.45],
      [L-0.42,w*0.83,w*0.45],[L-0.40,w*0.83,0],[L,w*0.83,0],
    ]
    case 'Leaf': {
      // A narrow neck swells into a convex blade with a tapered luminous vein.
      const blade:Section[]=[[-.82,w*.24,0],[0,w*.48,0],[L*.12,w*.33,0]]
      for(let i=1;i<=32;i++){
        const t=i/32
        const width=w*(.33*(1-t)+1.07*Math.sin(Math.PI*t)**1.55)+.012
        const vein=t>.12&&t<.78 ? w*.52*Math.sin(Math.PI*(t-.12)/.66)**1.3 : 0
        blade.push([L*(.12+.88*t),width,vein])
      }
      return blade
    }
    case 'Pencil': {
      const shoulder=L-w*2.48
      return [
        [-.96,w*.50,0],[.56,w*.50,0],[1.03,w*1.05,0],[1.31,w*1.05,0],
        [1.34,w*1.05,w*.69],[shoulder-.12,w*1.05,w*.69],
        [shoulder,w*1.05,w*.62],[L-w*1.02,w*.44,0],[L,.012,0],
      ]
    }
    case 'Sword':return [
      [-1,w*0.55,0],[1.12,w*0.73,0],[1.20,w*0.75,w*0.39],[L*0.69,w*1.4,w],
      [L*0.92,w*0.37,0],[L,0.012,0],
    ]
    case 'Mercedes':return isHour ? [
      [-1.1,0.3,0],[0.96,0.51,0],[1.02,0.51,0.26],[L*0.48,0.51,0.26],
      [L*0.49,0.51,0],[L*0.70,0.47,0],[L,0.012,0],
    ] : [
      [-1.12,0.23,0],[1.38,0.48,0],[1.43,0.48,0.27],[L*0.90,0.48,0.27],
      [L*0.91,0.48,0],[L,0.012,0],
    ]
  }
}

function disk(radius:number,height:number) {
  return new T.CylinderGeometry(radius,radius,height,48).rotateX(Math.PI/2)
}

export function createHands(c:Config,d:Dims,m:Materials) {
  const light = lume(c.handPigment,c.handGlow)
  const metal = m.metal(c.handMetal)
  const secondsMetal = new T.MeshStandardMaterial({color:c.secondColor,metalness:0.75,roughness:0.22})
  const root = new T.Group()
  const scale = d.dialR/14.15
  function arm(hour:boolean) {
    const L = (hour ? 0.597 : 0.90)*d.dialR
    const hand = new T.Group()
    const parts = new Parts()
    polishedArm(parts,profiles(c.hands,L,hour),metal,light.material,m.metal(c.handMetal,'dark'))
    parts.add(new T.PlaneGeometry(hour?3.0:2.5,L*1.07),light.spill,0,L*0.48,0.24)
    if (c.hands === 'Mercedes' && hour) {
      const y = L*0.65
      const ring = new T.Shape()
      ring.absarc(0,0,1.42,0,2*Math.PI,false)
      const hole = new T.Path()
      hole.absarc(0,0,1.16,0,2*Math.PI,true)
      ring.holes.push(hole)
      parts.add(extrusion(ring,0.19,0.035),metal,0,y,0.035)
      parts.add(disk(1.18,0.03),light.material,0,y,0.218)
      for (let i=0;i<3;i++) {
        const angle = i*Math.PI*2/3
        parts.add(new T.BoxGeometry(0.17,1.25,0.038),metal,-0.565*Math.sin(angle),y+0.565*Math.cos(angle),0.25,angle)
      }
    }
    parts.add(disk(hour?0.82:0.66,0.22),metal,0,0,0.097)
    parts.add(new T.TorusGeometry(hour?0.78:0.62,0.047,8,56),metal,0,0,0.198)
    parts.mount(hand)
    hand.position.z = hour ? 0.65 : 1.01
    root.add(hand)
    return hand
  }
  const hour = arm(true)
  const minute = arm(false)
  const second = new T.Group()
  const sweep = new Parts()
  const L = d.dialR*0.948
  const tail = -3.25*scale
  const needle = new T.Shape()
  needle.moveTo(-0.035,L)
  needle.lineTo(-0.089,0)
  needle.lineTo(-0.12,tail+0.39)
  needle.lineTo(0.12,tail+0.39)
  needle.lineTo(0.089,0)
  needle.lineTo(0.035,L)
  needle.closePath()
  sweep.add(extrusion(needle,0.042,0.013),secondsMetal)
  sweep.add(new T.TorusGeometry(0.47,0.092,10,48),secondsMetal,0,tail,0.036)
  if (c.hands === 'Mercedes') {
    sweep.add(disk(0.73,0.09),secondsMetal,0,L*0.75,0.035)
    sweep.add(disk(0.56,0.03),light.material,0,L*0.75,0.09)
    sweep.add(new T.PlaneGeometry(3,3),light.spill,0,L*0.75,0.12)
  }
  // Concentric turned shoulders, recessed pin and a rounded top jewel.
  sweep.add(disk(0.30,1.36),m.metal(c.handMetal,'satin'),0,0,-0.68)
  sweep.add(disk(0.475,0.18),metal,0,0,0.078)
  sweep.add(new T.TorusGeometry(0.38,0.086,12,64),metal,0,0,0.17)
  sweep.add(disk(0.293,0.061),m.metal(c.handMetal,'dark'),0,0,0.185)
  sweep.add(new T.SphereGeometry(0.20,24,16).scale(1,1,0.62),metal,0,0,0.214)
  sweep.mount(second)
  second.position.z = 1.44
  root.add(second)
  const gmt = c.movement==='NH34' ? createGmtHand(d,m,c) : null
  if(gmt)root.add(gmt)
  return {
    root,
    update(seconds:number,strength:number,explode:number) {
      if(gmt){
        gmt.rotation.z = gmtAngle(seconds,c.gmtOffset)
        gmt.position.z = -explode*1.4
      }
      hour.rotation.z = -2*Math.PI*seconds/43200
      minute.rotation.z = -2*Math.PI*seconds/3600
      second.rotation.z = -2*Math.PI*seconds/60
      root.position.z = explode*9
      minute.position.z = 1.01+explode*1.4
      second.position.z = 1.44+explode*2.8
      light.illuminate(strength)
    },
  }
}
