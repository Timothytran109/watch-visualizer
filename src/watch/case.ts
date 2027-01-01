import * as T from 'three'
import type { Config, Metal } from '../config'
import { lugDrop, type Assembly, type Dims, type Materials } from './shared'
import { knurl, ring, turn } from './caseHelpers'
import { createBezel } from './bezel'
import { createCrystal } from './crystal'
import { createMovement } from './movement'

type CrownPosition = NonNullable<Config['crownPosition']>
// Rotation about the watch axis. Positive Y is twelve.
const crownAngles:Record<CrownPosition,number> = {3:0,4:-Math.PI/6,9:Math.PI}
// Half width of the case pocket around a crown at 4.
const pocketHalf = 3.1
const cos30 = Math.cos(Math.PI/6)

/** Sweep a chamfered section down the wrist. The inner faces stay parallel
 * beyond the round case so both end links can sit between the lugs. */
function lugs(root:T.Group,d:Dims,m:Materials,metal:Metal,shape:Config['caseShape'],position:CrownPosition) {
  const L = d.lugY
  const stations = Array.from({length:33},(_,i)=>(L-.52)*i/32)
  stations.push(L-.33,L-.18,L-.08,L-.025,L)
  // Short support sections at the breaks keep the octagonal facets crisp.
  if(shape==='Octagonal'){
    for(const y of [L*.37,L*.73]) stations.push(y-.06,y,y+.06)
    stations.sort((a,b)=>a-b)
  }
  // The crown at 4 needs a pocket. Its floor is square to the stem.
  const pocketFloor = d.r+.05
  if(position===4){
    const corner = pocketFloor*.5+pocketHalf*cos30
    stations.push(corner-.06,corner,corner+.06)
    stations.sort((a,b)=>a-b)
  }
  const toe = shape==='Diver' ? 3.2 : shape==='Vintage' ? 1.9 : shape==='Integrated' ? 3.9 : 2.6
  const drop = shape==='Vintage' || shape==='Integrated' ? 1.45 : 1.33
  const sweep = (relieved:boolean) => stations.map(y=>{
    const t = y/L
    const inner = Math.max(d.lugWidth/2,Math.sqrt(Math.max(0,(d.r-1.46)**2-y*y)))
    // Vary the outline only. Preserve the circular seat, stem and lug opening.
    const taper = shape==='Cushion' ? t**4.6
      : shape==='Octagonal' ? Math.min(1,Math.max(0,(t-.37)/.36))
      : shape==='Diver' ? t**2.8
      : shape==='Vintage' ? t*t*(2.1-1.1*t)
      : shape==='Integrated' ? Math.max(0,(t-.18)/.82)**1.25
      : t*t*(1.77-.77*t)
    let outer = T.MathUtils.lerp(d.r+.02,d.lugWidth/2+toe,taper)
    if(relieved) outer = Math.min(outer,Math.max(
      (pocketFloor-y*.5)/cos30, // floor, square to the stem
      (y*cos30-pocketHalf)/.5 // side, parallel to the stem
    ))
    // Round over the toe, turn down the shoulder and narrow its polished bevel.
    const cut = .52-Math.sqrt(.52**2-Math.max(0,y-L+.52)**2)
    const u = inner+cut*.39, v = outer-cut*.65
    const top = .73-drop*t**3-cut
    const base = -4.67-.74*t*t+cut*.85
    const bevel = shape==='Octagonal' ? .52
      : shape==='Diver' ? .42+.28*t*t
      : shape==='Vintage' ? .2+.28*t*t
      : shape==='Integrated' ? .62
      : .14+.31*t*t
    const rise = Math.min(.3,(v-u)*.063)
    // [X, Z, finish, local occlusion, blend normals into the next surface]
    const section:number[][] = [
      [u+.15,top-.16,0,.59,0],
      [u+.20,top-.10,0,.89,0],
    ]
    for(let j=0;j<=8;j++) {
      const f = j/8
      const x = T.MathUtils.lerp(u+.23,v-bevel-.14,f)
      const z = top-.08+rise*(.49-2*(f-.45)**2)-.085*f
      const seat = T.MathUtils.smoothstep(Math.hypot(x,y)-d.r,-.56,1.76)
      const occlusion = (.35+.65*seat)*(1-.29*Math.exp(-f*8))
      section.push([x,z,j<8?1:0,occlusion,j>0 && j<8?1:0])
    }
    const shoulder = section[section.length-1][1]
    section.push(
      [v-bevel-.065,shoulder-.026,0,.93,1],[v-bevel,shoulder-.066,0,1,0],
      [v-.125,shoulder-.07-bevel*.81,0,1,0],[v-.072,shoulder-.19-bevel*.81,0,1,1],
      [v-.028,shoulder-.39-bevel*.78,0,1,1],
      [v+.024,top-1.42,0,.97,1],[v+.03,top-2.09,0,.98,1],[v-.011,base+1.51,0,1,1],
      [v-.081,base+.83,0,1,1],[v-.162,base+.49,0,1,1],[v-.227,base+.35,0,.98,0],
      [v-.46,base+.09,0,.95,0],[v-.58,base+.025,0,.9,1],[v-.675,base,1,.81,0],
      [u+.28,base,0,.64,0],[u+.075,base+.12,0,.63,1],[u,base+.265,0,.51,0],
      [u,top-.32,0,.37,0],[u+.15,top-.16,0,.59,0]
    )
    const arch = lugDrop(y,L)
    return section.map(([x,z,...rest])=>[x,z-arch,...rest])
  })
  const sections = sweep(false)
  const pocket = position===4 ? sweep(true) : sections
  const positions:number[] = [], uv:number[] = [], colors:number[] = []
  const indices:number[][] = [[],[]]
  for (const sx of [-1,1]) for (const sy of [-1,1]) {
    const quadrant = sx>0 && sy<0 ? pocket : sections
    const face = (kind:number,a:number,b:number,c:number) =>
      sx*sy>0 ? indices[kind].push(a,b,c) : indices[kind].push(a,c,b)
    const add = (i:number,j:number) => {
      const [x,z,,shade] = quadrant[i][j]
      positions.push(sx*x,sy*stations[i],z)
      uv.push((x+.064*stations[i])/10,stations[i]/22)
      colors.push(shade,shade,shade)
    }
    // Reuse longitudinal vertices on curved surfaces. Split on crisp edges.
    for (let j=0;j<sections[0].length-1;j++) {
      const kind = sections[0][j][2]
      const rows = sections.length
      if(!sections[0][j][4]) for(let i=0;i<rows;i++) add(i,j)
      for(let i=0;i<rows;i++) {
        const k = positions.length/3
        add(i,j+1)
        if(i) {
          face(kind,k-rows-1,k-1,k-rows)
          face(kind,k-rows,k-1,k)
        }
      }
    }
    const start = positions.length/3
    for (let j=0;j<sections[0].length-1;j++) {
      add(sections.length-1,j)
      if(j>=2) face(1,start,start+j-1,start+j)
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  geo.setIndex(indices.flat())
  geo.addGroup(0,indices[0].length,0)
  geo.addGroup(indices[0].length,indices[1].length,1)
  geo.computeVertexNormals()
  const normal = geo.attributes.normal
  for(let i=0;i<normal.count;i++) if(positions[3*i+1]===0) normal.setY(i,0)
  const finish = [m.metal(metal).clone(),m.metal(metal,'brushed').clone()]
  finish.forEach(mat=>mat.vertexColors=true)
  root.add(new T.Mesh(geo,finish))
}

/** Two shoulders beside the crown. Their tails end inside the case wall. */
function crownGuards(mount:T.Group,d:Dims,mat:T.Material,position:CrownPosition) {
  const r = d.r, bevel = .28
  for(const s of [-1,1]) {
    const shape = new T.Shape()
    shape.moveTo(r-2,2.98*s)
    shape.lineTo(r+1.7,2.98*s)
    shape.quadraticCurveTo(r+2.2,3*s,r+2.05,3.6*s)
    shape.bezierCurveTo(r+1.5,5.4*s,r-.4,6.6*s,r-2.4,8.2*s)
    shape.closePath()
    const guard = new T.Mesh(new T.ExtrudeGeometry(shape,{
      // At 4 the guard meets the lug where it starts to drop.
      depth:position===4 ? 3.25 : 3.4,curveSegments:32,
      bevelSize:bevel,bevelThickness:bevel,bevelOffset:-bevel,bevelSegments:4
    }),mat)
    guard.name = 'Crown guard'
    guard.position.z = -3.82
    mount.add(guard)
  }
}

function crown(root:T.Group,d:Dims,m:Materials,metal:Metal,caseMetal:Metal,position:CrownPosition,guards:boolean) {
  // The mount turns the crown and guards together about the watch axis.
  const mount = new T.Group()
  mount.name = 'Crown assembly'
  mount.rotation.z = crownAngles[position]
  root.add(mount)
  if(guards) crownGuards(mount,d,m.metal(caseMetal,'satin'),position)
  const group = new T.Group()
  mount.add(group)
  group.position.set(d.r-.22,0,-2.12)
  group.rotation.y = Math.PI/2
  const bright = m.metal(metal)
  const shadow = m.metal(metal,'dark')
  turn(group,shadow,[[1.62,-.31],[1.62,.65],[0,.65]],72)
  turn(group,bright,[[1.58,-.17],[1.93,-.17],[1.97,.26],[1.79,.42],[1.58,.42]],72)
  turn(group,bright,[
    [0,.55],[2.52,.55],[2.65,.63],[2.68,.85],[2.58,1.01],
    [2.58,2.59],[2.65,2.63],[2.64,2.77],[2.57,2.87],[2.27,3.03],[2.02,3.07],
    [1.91,3.00],[0,3.00]
  ],96)
  knurl(group,bright,38,[
    [2.57,.8,0,0],[2.68,.94,.145,.09],[2.68,2.54,.145,-.09],[2.57,2.72,0,0]
  ],.085)
  ring(group,shadow,1.92,.023,3.015)
  // Raised maker's insignia on the crown.
  const shape = new T.Shape()
  shape.moveTo(-1.36,.84)
  for(const [x,y] of [[-.75,.84],[0,-.54],[.75,.84],[1.36,.84],[0,-1.36]]) shape.lineTo(x,y)
  shape.closePath()
  const stamp = new T.Mesh(new T.ExtrudeGeometry(shape,{
    depth:.09,bevelSize:.035,bevelThickness:.035,bevelSegments:2
  }),bright)
  stamp.position.z = 3.001
  group.add(stamp)
}

type ChapterFinish = Exclude<NonNullable<Config['chapterRing']>,'Original'>
const chapterColors:Record<ChapterFinish,[base:string,ink:string]> = {
  Black:['#101215','#e9e7df'],
  Silver:['#c3c7ca','#15181b'],
  Blue:['#17325f','#eef1f4']
}

/** Thin insert on the rehaut slope. It stays outside the dial radius and
 * ends .12 mm below the crystal. Original keeps the bare metal rehaut. */
function createChapterRing(c:Config,d:Dims) {
  const group = new T.Group()
  group.name = 'Chapter ring'
  if(!c.chapterRing || c.chapterRing==='Original') return group
  const [base,ink] = chapterColors[c.chapterRing]
  const a = d.dialR
  const surface = {roughness:.5,metalness:.3}

  // U runs around the ring from 6 o'clock. Canvas top is the dial edge.
  const canvas = document.createElement('canvas')
  canvas.width = 4096
  canvas.height = 128
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = base
  ctx.fillRect(0,0,4096,128)
  ctx.fillStyle = ink
  ctx.fillRect(0,8,4096,4)
  // Draw both ends so the 6 o'clock mark is complete across the seam.
  for(let i=0;i<=60;i++) {
    const width = i%5 ? 5 : 13
    ctx.fillRect(i/60*4096-width/2,8,width,i%5?56:92)
  }
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.wrapS = T.RepeatWrapping
  map.anisotropy = 8

  // Match the rehaut's 144 segments to keep the narrow gap uniform.
  const face = new T.LatheGeometry([
    new T.Vector2(a+.515,2.08),new T.Vector2(a+.035,.24)
  ],144).rotateX(Math.PI/2)
  group.add(new T.Mesh(face,new T.MeshStandardMaterial({...surface,map})))
  turn(group,new T.MeshStandardMaterial({...surface,color:base}),[
    [a+.035,.24],[a+.07,.24],[a+.55,2.08],[a+.515,2.08]
  ])
  return group
}

export function createCase(c:Config,d:Dims,m:Materials):Assembly {
  const root = new T.Group()
  const metal = c.caseMetal==='Two-tone' ? 'Steel' : c.caseMetal
  const r = d.r, a = d.dialR, b = d.crystalR
  const bright = m.metal(metal)
  const shadow = m.metal(metal,'dark')
  const barrel = turn(root,bright,[
    [a+.06,-5.04],[r-1.5,-5.04],[r-1.08,-4.97],[r-.34,-4.48],[r-.14,-4.21],
    [r-.03,-3.79],[r+.04,-2.46],[r+.02,-.91],[r-.05,.17],[r-.15,.47],
    [r-.48,.76],[r-.78,.84],[r-.78,1.01],[a+.06,1.01],[a+.06,-5.04]
  ],192)
  // Relieve the cylindrical core beneath the continuous side wall.
  const p = barrel.geometry.attributes.position
  for(let i=0;i<p.count;i++) {
    const x = p.getX(i), y = p.getY(i)
    const overlap = T.MathUtils.smoothstep(Math.abs(x),d.lugWidth/2,d.lugWidth/2+3)
    const shoulder = T.MathUtils.smoothstep(Math.hypot(x,y),r-1.64,r-.42)
    p.setX(i,x-Math.sign(x)*.72*overlap*shoulder)
  }
  ring(root,shadow,r-.6,.12,.94)
  const crownPosition = c.crownPosition ?? 3
  lugs(root,d,m,metal,c.caseShape,crownPosition)
  crown(root,d,m,c.caseMetal==='Two-tone'?'Yellow gold':metal,metal,crownPosition,c.crownGuards ?? false)

  const rehaut = new T.Group()
  turn(rehaut,m.metal(metal,'satin'),[
    [a,-.03],[a+.32,-.03],[a+.32,1.035],[b,1.035],[b,2.19],
    [b-.14,2.19],[b-.23,2.13],[a+.07,.21],[a,.13],[a,-.03]
  ])
  ring(rehaut,bright,a+.018,.042,.117)
  ring(rehaut,shadow,b-.064,.045,2.186)
  const chapterRing = createChapterRing(c,d)

  const bezel = createBezel(c,d,m)
  const crystal = createCrystal(c,d)
  const {movement,rotor,back,animate} = createMovement(c,d,m)
  root.add(rehaut,chapterRing,bezel,crystal,movement,rotor,back)
  root.name = 'Case assembly'
  return {root,update:(_seconds,_night,explode,elapsed)=>{
    rehaut.position.z = 5*explode
    chapterRing.position.z = 8*explode
    bezel.position.z = 15*explode
    crystal.position.z = 23*explode
    movement.position.z = -7*explode
    rotor.position.z = -12*explode
    back.position.z = -18*explode
    animate(elapsed)
  }}
}
