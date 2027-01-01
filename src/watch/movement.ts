import * as T from 'three'
import { mergeGeometries, toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js'
import type { Config } from '../config'
import type { Dims, Materials } from './shared'
import { disk, knurl, printRing, ring, tau, turn } from './caseHelpers'
import { sapphire } from './crystal'
import * as layout from './movementLayout'

// This is an original illustrative calibre. Only its diameter and balance axis follow a drawing.
// Components are built from the rear, with positive local Z pointing out of the back.
function rearGroup() {
  const group = new T.Group()
  group.rotation.y = Math.PI
  return group
}

// Batch fixed hardware by finish. Leave the oscillating parts as separate assemblies.
function batch(group:T.Group) {
  const bins = new Map<T.Material,T.BufferGeometry[]>()
  for (const mesh of [...group.children]) {
    if (!(mesh instanceof T.Mesh) || mesh.material.transparent) continue
    const geo = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry
    mesh.updateMatrix()
    geo.applyMatrix4(mesh.matrix)
    const bin = bins.get(mesh.material) ?? []
    bin.push(geo)
    bins.set(mesh.material,bin)
    group.remove(mesh)
  }
  for(const [mat,geos] of bins) group.add(new T.Mesh(mergeGeometries(geos),mat))
}

// Engraved decoration in local coordinates follows the oscillating weight.
// Filter the machining lines before they become narrower than a pixel.
// Flat faces tilt the reflection normal. Bevels stay plain and polished.
const decorations = {
  bridge:{
    pattern:`vec2 plateDir = vec2(.94, .342);
      float plateCoord = dot(positionOnPlate, plateDir);
      float plateWidth = plateFootprint * .6207;
      float platePhase = fract(plateCoord * .6207);
      float plateBand = (2.0 * platePhase - 1.0)
        * smoothstep(0.0, max(.06, 1.5 * plateWidth), min(platePhase, 1.0 - platePhase))
        * (1.0 - smoothstep(.25, .6, plateWidth));`,
    slope:'.1 * plateBand + .025 * plateLine',
    tone:'0.91 + 0.17 * sin(plateCoord * 3.9) - 0.09 * cos(plateCoord * 7.8)'
  },
  rotor:{
    pattern:`float plateCoord = length(positionOnPlate);
      vec2 plateDir = positionOnPlate / max(plateCoord, .001);`,
    slope:'.045 * plateLine',
    tone:'.78 + .33 * cos(2.0 * atan(positionOnPlate.y, positionOnPlate.x) + .5)'
  },
  // Perlage: a grid of small circular-grained spots.
  plate:{
    pattern:`vec2 plateCell = (fract(positionOnPlate * .85) - .5) / .85;
      float plateCoord = length(plateCell);
      vec2 plateDir = plateCell / max(plateCoord, .001);`,
    slope:'.1 * plateLine',
    tone:'1.0 + .5 * (plateCoord - .4) * (1.0 - smoothstep(.15, .6, plateFootprint))'
  }
} as const

function decorated(base:T.MeshStandardMaterial, kind:keyof typeof decorations) {
  const {pattern,slope,tone}=decorations[kind]
  const varyings='varying vec2 positionOnPlate;\nvarying vec3 plateX;\nvarying vec3 plateY;\nvarying float plateFacing;\n'
  const material=base.clone()
  material.customProgramCacheKey=()=>`movement-${kind}`
  material.onBeforeCompile=shader=>{
    shader.vertexShader=varyings+shader.vertexShader.replace(
      '#include <begin_vertex>', `#include <begin_vertex>
      positionOnPlate = position.xy;
      plateX = normalMatrix * vec3(1.0, 0.0, 0.0);
      plateY = normalMatrix * vec3(0.0, 1.0, 0.0);
      plateFacing = smoothstep(.8, .98, normal.z);`)
    shader.fragmentShader=varyings+shader.fragmentShader.replace(
      '#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
      float plateFootprint = max(length(dFdx(positionOnPlate)), length(dFdy(positionOnPlate)));
      ${pattern}
      float plateLine = sin(plateCoord * 42.0) * (1.0 - smoothstep(.7, 3.14, plateFootprint * 42.0));
      roughnessFactor = mix(.12, roughnessFactor, plateFacing);`).replace(
      '#include <lights_physical_fragment>', `#include <lights_physical_fragment>
      // The UV grain frame is skewed and jumps between bevel segments. Equal roughness on
      // a square frame gives bevels an isotropic highlight for direct and reflected light.
      #ifdef USE_ANISOTROPY
      if (plateFacing < .5) {
        material.anisotropy = 0.0;
        material.alphaT = pow2(material.roughness);
        material.anisotropyT = normalize(cross(normal, abs(normal.y) < .9 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0)));
        material.anisotropyB = cross(normal, material.anisotropyT);
      }
      #endif`).replace(
      '#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      normal = normalize(normal + (plateX * plateDir.x + plateY * plateDir.y) * (${slope}) * plateFacing);`).replace(
      '#include <opaque_fragment>', `
      outgoingLight *= mix(1.0, (${tone}) * (1.0 + .14 * plateLine), plateFacing);
      #include <opaque_fragment>`)
  }
  return material
}

// Contact shading is geometry with vertex alpha, so it needs no texture or extra pass.
// The callback maps u (counterclockwise) and v (outward) to x, y, z and alpha.
function shadeSheet(cols:number,rows:number,at:(u:number,v:number)=>[number,number,number,number]) {
  const positions:number[] = [], colors:number[] = [], indices:number[] = []
  for(let j=0;j<=rows;j++) for(let i=0;i<=cols;i++) {
    const [x,y,z,alpha] = at(i/cols,j/rows)
    positions.push(x,y,z)
    colors.push(0,0,0,alpha)
    if(i<cols && j<rows) {
      const k = j*(cols+1)+i, n = k+cols+1
      indices.push(k,n,n+1,k,n+1,k+1)
    }
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  geometry.setAttribute('color',new T.Float32BufferAttribute(colors,4))
  geometry.setIndex(indices)
  return geometry
}

function shading() {
  return new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false})
}

function outline(arcs:layout.Arc[]) {
  const shape = new T.Shape()
  for(const [x,y,r,start,end] of arcs)
    shape.absarc(x,y,r,T.MathUtils.degToRad(start),T.MathUtils.degToRad(end),end<start)
  shape.closePath()
  return shape
}

function bridge(root:T.Group,mat:T.Material,shape:T.Shape,z:number,depth:number,bevel=.07) {
  // A 20 degree crease smooths arcs and near-tangent joins. Outline corners turn by 22 degrees or more.
  const mesh = new T.Mesh(toCreasedNormals(new T.ExtrudeGeometry(shape,{
    depth,bevelSize:bevel,bevelThickness:bevel,bevelSegments:1,curveSegments:24
  }),.35),mat)
  mesh.position.z = z
  root.add(mesh)
  return mesh
}

function wheel(root:T.Group,mat:T.Material,r:number,z:number,n:number) {
  // Brass wheel with teeth and five open spokes.
  const shape = new T.Shape()
  layout.toothContour(r,n).forEach(([x,y],i)=>i ? shape.lineTo(x,y) : shape.moveTo(x,y))
  shape.closePath()
  for(let j=0;j<5;j++) {
    const start = (j+.04)*tau/5, end = (j+.96)*tau/5
    const hole = new T.Path()
    hole.absarc(0,0,r*.84,start,end,false)
    hole.absarc(0,0,r*.24,end-.14,start+.14,true)
    hole.closePath()
    shape.holes.push(hole)
  }
  const mesh = new T.Mesh(new T.ExtrudeGeometry(shape,{
    depth:.22,bevelEnabled:false,curveSegments:5
  }),mat)
  mesh.position.z = z
  root.add(mesh)
  return mesh
}

function arcedText(ctx:CanvasRenderingContext2D,text:string|string[],r:number,angle:number,spacing:number,reverse=false) {
  ctx.save()
  ctx.rotate(angle-(text.length-1)*spacing*.5)
  for (const ch of text) {
    ctx.save()
    ctx.translate(0,-r)
    if(reverse) ctx.rotate(Math.PI)
    ctx.fillText(ch,0,0)
    ctx.restore()
    ctx.rotate(spacing)
  }
  ctx.restore()
}

function caseback(c:Config,d:Dims,m:Materials) {
  const back = rearGroup()
  const metal = c.caseMetal==='Two-tone' ? 'Steel' : c.caseMetal
  const edge = m.metal(metal)
  const dark = m.metal(metal,'dark')
  const r = d.r-1.65, a = d.dialR-1.31
  // The rotor keeps its size, so a small case is undercut below the display window.
  const bore = layout.rotorBore(a+.06)
  const undercut:[number,number][] = bore>a+.06 ? [[a,6.45],[bore,6.17]] : []
  ring(back,dark,r-.43,.105,5.083)
  turn(back,edge,[
    [bore,5.12],[r-.18,5.12],[r+.02,5.32],[r+.02,5.69],
    [r-.57,6.27],[r-.57,6.9],[r-1,7.36],[r-1.32,7.64],
    [a+.42,7.64],[a+.16,7.56],[a,7.41],[a,6.71],...undercut,[bore,5.12]
  ])
  knurl(back,edge,108,[
    [r-.39,6,0,0],[r-.41,6.18,.18,0],[r-.41,6.9,.18,-.04],[r-.73,7.12,0,0]
  ],.075)
  turn(back,m.metal(metal,'brushed'),[
    [r-1.3,7.62],[r-1.4,7.71],[a+.51,7.71],[a+.38,7.62]
  ])
  const inner = a+.5, outer = r-1.4
  printRing(back,outer,inner,7.718,ctx=>{
    ctx.fillStyle = '#191716'
    ctx.textBaseline = 'middle'
    ctx.textAlign = 'center'
    ctx.font = '600 1px Arial'
    arcedText(ctx,'S A P P H I R E   •   C R Y S T A L',(inner+outer)/2,0,.049)
    arcedText(ctx,c.movement==='Manual'?'H A N D   W O U N D':'A U T O M A T I C   •   M E C H A N I C A L',(inner+outer)/2,Math.PI,-.049,true)
    for(const dir of [-1,1]) {
      ctx.beginPath()
      ctx.arc(dir*(inner+outer)/2,0,.23,0,tau)
      ctx.fill()
    }
  })
  ring(back,dark,a,.055,7.38)
  turn(back,sapphire(),[[0,6.7],[a,6.7],[a,7.26],[a-.1,7.36],[0,7.36]]).renderOrder=5
  return back
}

export function createMovement(c:Config,d:Dims,m:Materials) {
  const movement = rearGroup()
  const rotor = rearGroup()
  rotor.visible = c.movement!=='Manual'
  const balance = new T.Group()
  const back = caseback(c,d,m)
  const r = layout.plateRadius
  const bright = m.metal('Steel')
  const satin = m.metal('Steel','satin')
  const brushed = m.metal('Steel','brushed')
  const dark = m.metal('Steel','dark')
  const brass = m.metal('Yellow gold','satin')
  const gold = m.metal('Yellow gold')
  const blue = new T.MeshStandardMaterial({color:0x1d3957,roughness:.2,metalness:.88})
  const ruby = new T.MeshStandardMaterial({color:0xa30935,roughness:.12,metalness:.34})

  turn(movement,satin,[[0,.96],[r-.08,.96],[r,1.18],[r,3.38],[r-.18,3.55],[0,3.55]])
  disk(movement,decorated(dark,'plate'),r-.55,3.56,.06,112)
  ring(movement,bright,r-.41,.07,3.55)
  // A plain holder ring fills the space between the movement and the case.
  const holder = d.dialR-.11
  turn(movement,satin,[[r+.05,.96],[holder,.96],[holder,3.3],[r+.17,3.3],[r+.05,3.18],[r+.05,.96]])
  // The power train and the balance are exposed between the sculpted bridges.
  const striped=decorated(brushed,'bridge')
  const {upperBridge,lowerBridge,balanceCock} = layout
  // Every foot is rooted in the deck.
  bridge(movement,striped,outline(upperBridge.outline),3.58,.75)
  bridge(movement,striped,outline(lowerBridge.outline),3.58,.66)
  bridge(movement,striped,outline(layout.cockFoot),3.58,.61)
  bridge(movement,striped,outline(balanceCock.outline),4.27,.09)

  const seats:T.BufferGeometry[] = []
  function seat(x:number,y:number,z:number,inner:number,outer:number) {
    seats.push(shadeSheet(32,4,(u,v)=>{
      const a = u*tau, s = inner+(outer-inner)*v
      return [x+s*Math.cos(a),y+s*Math.sin(a),z,.55*(1-v*v)**2]
    }))
  }
  function rim(x:number,y:number,z:number,r:number,material:T.Material) {
    const rim=new T.Mesh(new T.TorusGeometry(r,.055,6,32),material)
    rim.position.set(x,y,z)
    movement.add(rim)
  }
  function screw(x:number,y:number,z:number,size=layout.screwRadius) {
    seat(x,y,z,size+.12,size+.38)
    rim(x,y,z+.061,size+.06,bright)
    disk(movement,dark,size+.18,z,.075,24).position.set(x,y,z)
    disk(movement,blue,size,z+.065,.13,24).position.set(x,y,z+.065)
    const slot = new T.Mesh(new T.BoxGeometry(size*1.86,.11,.01),dark)
    slot.position.set(x,y,z+.133)
    slot.rotation.z = 2*x+y
    movement.add(slot)
  }
  function bearing(x:number,y:number,z:number) {
    // Only jewels set in a bridge have a surface around them to shade.
    if(z>4.3) seat(x,y,z,.70,.98)
    rim(x,y,z+.075,.715,dark)
    rim(x,y,z+.127,.53,bright)
    disk(movement,gold,.68,z,.17,32).position.set(x,y,z)
    disk(movement,ruby,.45,z+.09,.10,24).position.set(x,y,z+.09)
    disk(movement,bright,.16,z+.15,.07,16).position.set(x,y,z+.15)
  }
  for(const {x,y,r:radius,teeth,phase} of layout.wheels) {
    const gear = wheel(movement,brass,radius,3.69,teeth)
    gear.position.set(x,y,3.69)
    gear.rotation.z = phase
    seat(x,y,3.605,radius*.8,radius+.6)
    rim(x,y,3.92,radius*.90,gold)
    bearing(x,y,4.01)
  }
  // Seat the hardware just above each polished bridge top.
  for(const [{screws,jewels},z] of [[upperBridge,4.42],[lowerBridge,4.32],[balanceCock,4.44]] as const) {
    for(const [x,y] of screws) screw(x,y,z)
    for(const [x,y] of jewels) bearing(x,y,z+.01)
  }

  // The same balance as the dial side. The cock above carries its jewel.
  const {x:balanceX,y:balanceY} = layout.mirrored(layout.balance), rimR = layout.balance.rim
  balance.position.set(balanceX,balanceY,0)
  movement.add(balance)
  seat(balanceX,balanceY,3.605,rimR-.63,rimR+.62)
  turn(balance,gold,[[rimR-.3,3.86],[rimR,3.86],[rimR,4.13],[rimR-.3,4.13],[rimR-.3,3.86]],64)
  for(let j=0;j<3;j++) {
    const a = tau*j/3+tau/4 // The arms line up with the dial side.
    const stem = new T.Mesh(new T.BoxGeometry(rimR-.19,.22,.17),brass)
    const middle = (rimR-.19)/2
    stem.position.set(middle*Math.cos(a),middle*Math.sin(a),3.96)
    stem.rotation.z = a
    balance.add(stem)
  }
  const spring = Array.from({length:154},(_,i)=>{
    const a = i*.27,radius=.37+.014*i
    return new T.Vector3(Math.cos(a)*radius,Math.sin(a)*radius,4.1)
  })
  balance.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(spring),180,.038,4),blue))
  movement.add(new T.Mesh(mergeGeometries(seats),shading()))

  // Oscillating half-weight with a pierced, bevelled hub.
  const w = layout.rotor.radius
  const shape = new T.Shape()
  shape.absarc(0,0,w,Math.PI+.19,tau-.19,false)
  shape.absarc(0,0,2.3,.42,Math.PI-.42,false)
  shape.closePath()
  for (let j=0;j<2;j++) {
    const hole = new T.Path()
    const start = Math.PI+.32+j*1.35, end = start+1.16
    hole.absarc(0,0,w-3.08,start,end,false)
    hole.absarc(0,0,3,end-.11,start+.11,true)
    hole.closePath()
    shape.holes.push(hole)
  }
  bridge(rotor,decorated(brushed,'rotor'),shape,5.01,.77,layout.rotor.bevel)
  // Soft shade below the weight. It lies on the movement and fades as the rotor lifts away.
  const shadow = new T.Mesh(shadeSheet(72,8,(u,v)=>{
    const edge = .5-.61*v, s = 2.3+(w-1.95)*v
    const a = Math.PI-edge+u*(Math.PI+2*edge)
    const fade = T.MathUtils.smoothstep(Math.min(u,1-u),0,.07)*T.MathUtils.smoothstep(1-v,0,.12)
    return [s*Math.cos(a),s*Math.sin(a),4.66,fade]
  }),shading())
  const rotorAt = new T.Vector3(), movementAt = new T.Vector3()
  shadow.visible = rotor.visible
  shadow.onBeforeRender = () => {
    rotorAt.setFromMatrixPosition(rotor.matrixWorld)
    movementAt.setFromMatrixPosition(movement.matrixWorld)
    shadow.material.opacity = .38*Math.max(0,1-rotorAt.distanceTo(movementAt)/3)
  }
  movement.add(shadow)
  const strip = new T.Shape()
  strip.absarc(0,0,w-.12,Math.PI+.23,tau-.23,false)
  strip.absarc(0,0,w-.48,tau-.23,Math.PI+.23,true)
  strip.closePath()
  bridge(rotor,gold,strip,5.89,.11,.02)
  if(c.branding && c.brand.trim()) {
    // Measure, space and draw the same visible characters.
    const brand = c.brand.toUpperCase()
    // Firefox before 125 has no Segmenter.
    const text = 'Segmenter' in Intl ? Array.from(new Intl.Segmenter().segment(brand),s=>s.segment) : [...brand]
    const textR = w-1.72, spacing = Math.min(.151,2.3/text.length)
    printRing(rotor,w-.62,w-2.9,5.907,ctx=>{
      ctx.fillStyle = '#17130c'
      ctx.textBaseline = 'middle'
      ctx.textAlign = 'center'
      // Shrink wide or crowded letters so that they stay apart.
      ctx.font = 'bold 100px Georgia'
      const widths = text.map(ch=>ctx.measureText(ch).width/100)
      ctx.font = `bold ${layout.letterSize(widths,spacing,textR,1.45)}px Georgia`
      arcedText(ctx,text,textR,Math.PI,-spacing,true)
    })
  }
  turn(rotor,bright,[[0,4.41],[1.61,4.41],[1.61,6.01],[1.44,6.16],[0,6.16]],56)
  ring(rotor,gold,1.567,.064,6.113)
  for(let i=0;i<8;i++){
    const a=i*tau/8
    disk(rotor,dark,.081,6.17,.04,12).position.set(1.33*Math.cos(a),1.33*Math.sin(a),6.17)
  }
  disk(rotor,dark,1.2,6.17,.04,56)
  disk(rotor,gold,.83,6.24,.14,48)
  disk(rotor,blue,.51,6.34,.11,32)
  for(const group of [movement,balance,rotor]) batch(group)
  return {movement,rotor,back,animate:(elapsed:number)=>{
    balance.rotation.z = layout.rearBalanceAngle(elapsed)
    rotor.rotation.z = .48*Math.sin(elapsed*.67)+.22*Math.sin(elapsed*1.71)
    shadow.rotation.z = rotor.rotation.z
  }}
}
