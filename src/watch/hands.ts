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

function mirrored<P extends T.Path>(path:P,rows:[y:number,halfWidth:number][]):P {
  for(const [i,[y,w]] of rows.entries()) {
    if (!i) path.moveTo(-w,y)
    else path.lineTo(-w,y)
  }
  for(const [y,w] of [...rows].reverse()) path.lineTo(w,y)
  path.closePath()
  return path
}

// Pierced sword frame. The opening passes through both the body and the metal
// edge plate, and the pigment sits on the solid tip beyond the bridge.
function skeletonArm(parts:Parts,L:number,isHour:boolean,body:T.Material,paint:T.Material,edge:T.Material) {
  const k = isHour ? 1 : 0.8
  const shoulder = L*0.66
  const rail = (y:number)=>k*(0.5+0.5*(y-0.9)/(shoulder-0.9))-0.2
  function frame(grow:number) {
    const shape = mirrored(new T.Shape(),[
      [-1.1,k*0.3+grow],[0.9,k*0.5+grow],[shoulder,k+grow],[L,0.03+grow],
    ])
    shape.holes.push(mirrored(new T.Path(),[
      [1.25+grow,rail(1.25)-grow],[L*0.62-grow,rail(L*0.62)-grow],
    ]))
    return shape
  }
  parts.add(extrusion(frame(0.07),0.035,0.01),edge,0,0,-0.045)
  parts.add(extrusion(frame(0),0.08,0.035),body,0,0,0.035)
  const inlay = mirrored(new T.Shape(),[[L*0.69,k*0.91-0.2],[L*0.87,k*0.38-0.2]])
  parts.add(extrusion(inlay,0.025,0),paint,0,0,0.143)
}

function profiles(style:Exclude<Config['hands'],'Skeleton'>,L:number,isHour:boolean):Section[] {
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
    case 'Snowflake': {
      // Square set on its corner, larger on the hour hand.
      if (isHour) {
        const y = L*0.7
        return [
          [-1.1,0.3,0],[0.96,0.5,0],[1.02,0.5,0.27],[y-1,0.5,0.27],[y,1.5,1.24],
          [y+1,0.5,0.27],[y+1.06,0.44,0],[L,0.012,0],
        ]
      }
      const y = L-1.7
      return [
        [-1.12,0.23,0],[1.2,0.44,0],[1.26,0.44,0.25],[y-0.36,0.44,0.25],[y,0.8,0.56],
        [y+0.4,0.4,0.18],[y+0.46,0.35,0],[L,0.012,0],
      ]
    }
    case 'Cathedral': {
      // Three luminous panes separated by solid metal collars.
      const k = isHour ? 1 : 0.72
      const panes:Section[] = [
        [0.12,0.36,0],[0.135,0.37,0.18],[0.36,0.48,0.28],[0.375,0.5,0],
        [0.40,0.66,0],[0.415,0.74,0.5],[0.48,1.06,0.8],[0.55,1.2,0.94],[0.62,1.04,0.78],[0.69,0.72,0.46],[0.705,0.66,0],
        [0.73,0.6,0],[0.745,0.58,0.36],[0.84,0.38,0.16],[0.855,0.35,0],[1,0.012,0],
      ]
      return [
        [-1,0.26*k,0],[0,0.34*k,0],
        ...panes.map(([t,half,vein]):Section=>[t*L,half*k,vein*k]),
      ]
    }
    case 'Syringe': {
      // Parallel luminous barrel, short shoulder and a long fine needle.
      const end = L*0.66
      return [
        [-0.96,w*0.5,0],[0.86,w*0.5,0],[1.08,w*1.1,0],[1.14,w*1.1,w*0.74],
        [end-0.12,w*1.1,w*0.74],[end-0.06,w*1.1,0],[end,w*1.1,0],
        [end+0.36,0.11,0],[L-0.2,0.085,0],[L,0.012,0],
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

// Meridiano Found Rocket. The supplier gives 13.5 mm from center to tip. The other
// sizes are scaled from its product photo. The hand keeps this size on every dial.
const rocket = { reach:13.5, tail:4.1 }
export const rocketHull:[x:number,y:number][] = [
  [2.02,0],[1.58,-.29],[1.11,-.46],[.64,-.58],[.16,-.63],[-.15,-1.01],[-.44,-.94],[-.76,-.78],
  [-1.04,-.67],[-1.46,-.6],[-1.63,-.28],[-1.91,-.28],[-1.65,0],
]
export const rocketBody:[x:number,y:number][] = [
  [1.60,0],[1.34,-.22],[.87,-.4],[.17,-.47],[-.11,-.68],[-.37,-.83],[-.62,-.69],
  [-.72,-.37],[-1.09,-.33],[-1.3,-.19],[-1.37,0],
]
// Smooth the first points of a half outline, offset it, mirror it about the flight axis and lift it to y.
export function rocketOutline(half:[number,number][],smooth:number,y:number,grow=0) {
  const points = half.map(([a,b])=>new T.Vector2(a,b))
  const lower = [...new T.SplineCurve(points.slice(0,smooth)).getPoints(smooth*5),...points.slice(smooth)]
  const last = lower.length-1
  const moved = lower.map((p,i)=>{
    if(!i || i===last) return new T.Vector2(p.x+Math.sign(p.x)*grow,0)
    const along = lower[i+1].clone().sub(lower[i-1]).normalize()
    return new T.Vector2(p.x-along.y*grow,p.y+along.x*grow)
  // An inward offset can carry points near the ends over the axis, where the halves would cross.
  }).filter((p,i)=>!i || i===last || p.y<-.01)
  const upper = moved.slice(1,-1).reverse().map(p=>new T.Vector2(p.x,-p.y))
  return [...moved,...upper].map(p=>new T.Vector2(p.x,p.y+y))
}

function rocketSweep(parts:Parts,metal:T.Material,edge:T.Material,light:ReturnType<typeof lume>) {
  const axis = rocket.reach-1.01
  const frame = new T.Shape(rocketOutline(rocketHull,5,axis))
  frame.holes.push(new T.Path(rocketOutline(rocketBody,rocketBody.length,axis)))
  // The bevel cuts inward, so the outline keeps its measured size.
  parts.add(new T.ExtrudeGeometry(frame,{depth:.05,bevelSize:.05,bevelOffset:-.05,bevelThickness:.045,bevelSegments:1,curveSegments:8}).translate(0,0,.045),metal)
  // Dark floor behind the pigment reads as the wall of the recess.
  parts.add(extrusion(new T.Shape(rocketOutline(rocketBody,rocketBody.length,axis,.03)),.02,0),edge,0,0,.02)
  parts.add(extrusion(new T.Shape(rocketOutline(rocketBody,rocketBody.length,axis,-.06)),.04,0),light.material,0,0,.035)
  const stem = mirrored(new T.Shape(),[[-rocket.tail,.05],[0,.09],[axis-.72,.09]])
  parts.add(extrusion(stem,.06,.02),metal)
  parts.add(new T.PlaneGeometry(5,3.2),light.spill,0,axis,.16)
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
    // Enamel covers the arm faces. A polished metal edge then frames the color.
    const color = hour ? c.hourColor : c.minuteColor
    const body = color ? new T.MeshStandardMaterial({color,metalness:0,roughness:0.2}) : metal
    const edge = color ? metal : m.metal(c.handMetal,'dark')
    if (c.hands === 'Skeleton') {
      skeletonArm(parts,L,hour,body,light.material,edge)
      // Keep the glow on the tip so the opening stays clear at night.
      parts.add(new T.PlaneGeometry(hour?2.6:2.2,L*0.32),light.spill,0,L*0.78,0.24)
    } else {
      polishedArm(parts,profiles(c.hands,L,hour),body,light.material,edge)
      parts.add(new T.PlaneGeometry(hour?3.0:2.5,L*1.07),light.spill,0,L*0.48,0.24)
    }
    if (c.hands === 'Cathedral') {
      parts.add(new T.BoxGeometry(0.1,L*0.25,0.07),metal,0,L*0.55,0.17)
    }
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
  if (c.secondHand === 'Rocket') rocketSweep(sweep,secondsMetal,m.metal(c.handMetal,'dark'),light)
  else {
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
