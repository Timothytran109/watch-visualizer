import test from 'node:test'
import assert from 'node:assert/strict'
import { registerHooks } from 'node:module'
import * as T from 'three'
import * as layout from '../src/watch/movementLayout.ts'
import { initial, sizes } from '../src/config.ts'
import { dimensions } from '../src/watch/shared.ts'

// Build the real meshes in Node. The app omits file extensions and draws text on a canvas.
registerHooks({resolve:(name,context,next)=>
  next(name.startsWith('.') && context.parentURL?.includes('/src/') && !/\.\w+$/.test(name) ? name+'.ts' : name,context)})
const draws:{text:string,font:string,angle:number}[] = []
const turns = [0]
const ctx = new Proxy({
  measureText:()=>({width:80}),
  save:()=>{turns.push(turns.at(-1)!)},
  restore:()=>{turns.pop()},
  rotate:(a:number)=>{turns[turns.length-1] += a},
  fillText:(text:string)=>{draws.push({text,font:String(ctx.font),angle:turns.at(-1)!})}
} as Record<string,unknown>,{get:(o,k:string)=>o[k] ?? (()=>{})})
Object.assign(globalThis,{document:{createElement:()=>({getContext:()=>ctx})}})
const { createMovement } = await import('../src/watch/movement.ts')
const { createBalance } = await import('../src/watch/openHeart.ts')
const { Parts } = await import('../src/watch/dialDetails.ts')
const finishes = new Map<string,T.MeshStandardMaterial>()
const materials = {metal:(type:string,finish='polished')=>{
  const key = type+finish
  if(!finishes.has(key)) finishes.set(key,new T.MeshStandardMaterial({name:key}))
  return finishes.get(key)!
}}
const build = (size:number,brand=initial.brand) => createMovement({...initial,size,brand} as never,
  dimensions({size} as Parameters<typeof dimensions>[0]),materials as never)

/** Triangle corners of every mesh below a group, in the frame of that group. */
function triangles(root:T.Object3D) {
  root.updateMatrixWorld(true)
  const inverse = root.matrixWorld.clone().invert(), found:T.Vector3[][] = []
  root.traverse(mesh=>{
    if(!(mesh instanceof T.Mesh)) return
    const geometry = mesh.geometry.clone().applyMatrix4(inverse.clone().multiply(mesh.matrixWorld))
    const index = geometry.index, position = geometry.attributes.position
    const count = index ? index.count : position.count
    for(let i=0;i<count;i+=3) found.push([0,1,2].map(k=>
      new T.Vector3().fromBufferAttribute(position,index ? index.getX(i+k) : i+k)))
  })
  return found
}
const outer = (root:T.Object3D) => Math.max(...triangles(root).flat().map(p=>Math.hypot(p.x,p.y)))

const { balance, bridges, wheels, plateRadius } = layout
const axis = layout.mirrored(balance)
const bevel = .07
const gap = (x:number,y:number,r:number) => Math.hypot(x-axis.x,y-axis.y)-r-balance.rim
const tip = (wheel:{r:number}) => wheel.r+layout.toothHeight

/** Sample the arcs and the straight joins as one closed polygon. */
function polygon(arcs:layout.Arc[]) {
  const corners = arcs.flatMap(([x,y,r,a,b])=>Array.from({length:61},(_,i)=>{
    const angle = (a+(b-a)*i/60)*Math.PI/180
    return [x+r*Math.cos(angle),y+r*Math.sin(angle)]
  }))
  return corners.flatMap(([x,y],i)=>{
    const [u,v] = corners[(i+1)%corners.length]
    return Array.from({length:40},(_,j)=>[x+(u-x)*j/40,y+(v-y)*j/40])
  })
}
function inside(points:number[][],x:number,y:number) {
  let hit = false
  points.forEach(([ax,ay],i)=>{
    const [bx,by] = points[(i+1)%points.length]
    if(ay>y!==by>y && x<ax+(y-ay)*(bx-ax)/(by-ay)) hit = !hit
  })
  return hit
}
const nearest = (points:number[][],x:number,y:number) => Math.min(...points.map(p=>Math.hypot(p[0]-x,p[1]-y)))

test('both sides place one balance on the drawing axis',()=>{
  assert.deepEqual([balance.x,balance.y],[-6.827,-.558])
  assert.deepEqual(axis,{x:6.827,y:-.558})
  // The rear group turns 180 degrees about Y, so x changes sign and y stays.
  assert.deepEqual(layout.mirrored(axis),{x:balance.x,y:balance.y})
})
test('the balance turns one way in watch coordinates',()=>{
  for(let t=0;t<2;t+=.037) {
    const a = layout.balanceAngle(t), b = layout.rearBalanceAngle(t)
    const front = [Math.cos(a),Math.sin(a)]
    // The same mark rests at -X seen from behind, then turns in the rear frame.
    const rear = layout.mirrored({x:-Math.cos(b),y:-Math.sin(b)})
    assert.ok(Math.abs(front[0]-rear.x)<1e-9 && Math.abs(front[1]-rear.y)<1e-9)
  }
  assert.ok(layout.balanceAngle(.05)*layout.rearBalanceAngle(.05)<0)
})
test('wheels, screws, jewels and bridges clear the balance rim',()=>{
  for(const w of wheels) assert.ok(gap(w.x,w.y,tip(w))>.1)
  for(const b of bridges) {
    for(const [x,y] of b.screws) assert.ok(gap(x,y,layout.screwSeat)>.1)
    for(const [x,y] of b.jewels) if(b!==layout.balanceCock) assert.ok(gap(x,y,layout.jewelRadius)>.1)
  }
  // The cock crosses above the rim. Its foot and the other bridges share the rim's level.
  for(const arcs of [layout.upperBridge.outline,layout.lowerBridge.outline,layout.cockFoot]) {
    const points = polygon(arcs)
    assert.ok(nearest(points,axis.x,axis.y)-bevel-balance.rim>.1)
    assert.ok(!inside(points,axis.x,axis.y))
    for(const w of wheels) {
      assert.ok(nearest(points,w.x,w.y)-bevel-tip(w)>.1)
      assert.ok(!inside(points,w.x,w.y))
    }
  }
  assert.deepEqual(layout.balanceCock.jewels,[[axis.x,axis.y]])
})
test('neighboring wheels mesh without deep overlap',()=>{
  wheels.forEach((a,i)=>wheels.slice(i+1).forEach((b,j)=>{
    const overlap = tip(a)+tip(b)-Math.hypot(a.x-b.x,a.y-b.y)
    if(j===0) assert.ok(overlap>.02 && overlap<=layout.toothHeight,`overlap ${overlap}`)
    else assert.ok(overlap<0)
  }))
})
test('phased teeth never cross',()=>{
  const contour = (w:typeof wheels[number]) => layout.toothContour(w.r,w.teeth).map(([x,y])=>[
    w.x+x*Math.cos(w.phase)-y*Math.sin(w.phase),w.y+x*Math.sin(w.phase)+y*Math.cos(w.phase)])
  const side = (a:number[],b:number[],p:number[]) => Math.sign((b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0]))
  for(const [a,b] of [[wheels[0],wheels[1]],[wheels[1],wheels[2]]]) {
    const A = contour(a), B = contour(b)
    A.forEach((p,i)=>B.forEach((u,j)=>{
      const q = A[(i+1)%A.length], v = B[(j+1)%B.length]
      assert.ok(side(p,q,u)===side(p,q,v) || side(u,v,p)===side(u,v,q),`teeth ${i} and ${j}`)
    }))
  }
})
test('both rendered balance rims share one radius',()=>{
  const rear = build(40).movement.children.find(o=>o instanceof T.Group)!
  const root = new T.Group()
  createBalance(initial,materials as never,new T.Shape(),new Parts(),root)
  const front = root.children[0].children.find(o=>o instanceof T.Group)!
  assert.ok(Math.abs(outer(rear)-balance.rim)<1e-4,`rear ${outer(rear)}`)
  assert.ok(Math.abs(outer(front)-balance.rim)<1e-4,`front ${outer(front)}`)
})
test('the rotor swings clear of the caseback in every size',()=>{
  // The case is round, so the radius and height plane holds the clearance for a full swing.
  type Point = [number,number]
  const edges = (root:T.Object3D) => {
    const found = new Map<string,[Point,Point]>()
    for(const t of triangles(root)) for(let i=0;i<3;i++) {
      const [a,b] = [t[i],t[(i+1)%3]].map((p):Point=>[Math.hypot(p.x,p.y),p.z])
      found.set([...a,...b].map(v=>v.toFixed(3)).join(),[a,b])
    }
    return [...found.values()]
  }
  const distance = ([x,y]:Point,[[a,b],[c,d]]:[Point,Point]) => {
    const u = c-a, v = d-b, t = Math.max(0,Math.min(1,((x-a)*u+(y-b)*v)/(u*u+v*v || 1)))
    return Math.hypot(x-a-t*u,y-b-t*v)
  }
  for(const size of sizes) {
    const {rotor,back} = build(size)
    const weight = edges(rotor).filter(([a])=>a[0]>11.5), wall = edges(back).filter(([a,b])=>Math.min(a[1],b[1])<6.7)
    let clear = Infinity
    for(const r of weight) for(const w of wall) {
      clear = Math.min(clear,...r.map(p=>distance(p,w)),...w.map(p=>distance(p,r)))
      // A wall edge at the height of a rotor corner must lie outside it.
      const [[a,b],[c,d]] = w, [x,y] = r[0]
      if((b-y)*(d-y)<0) assert.ok(a+(c-a)*(y-b)/(d-b)>x,`${size} mm wall inside the rotor`)
    }
    assert.ok(clear>=.1,`${size} mm clearance ${clear}`)
  }
})
test('the cock foot is rooted in the deck',()=>{
  const points = triangles(build(36).movement).flat()
  const foot = points.filter(p=>{
    const r = Math.hypot(p.x,p.y), a = Math.atan2(p.y,p.x)*180/Math.PI
    return r>12.7 && r<12.95 && a>4 && a<27
  })
  const deck = Math.max(...points.filter(p=>Math.abs(Math.hypot(p.x,p.y)-(plateRadius-.55))<1e-3).map(p=>p.z))
  assert.ok(Math.abs(deck-3.59)<1e-4)
  assert.ok(Math.min(...foot.map(p=>p.z))<deck)
  assert.ok(Math.max(...foot.map(p=>p.z))<4.45)
})
test('rotor letters shrink only when neighbors would touch',()=>{
  const r = layout.rotor.radius-1.72
  assert.equal(layout.letterSize([.76,.72,.69,.69,.83,.85,.72],.151,r,1.45),1.45)
  for(const [widths,spacing] of [[[1.13,1.13,1.13,.25,1.13,.76],2.3/18],[Array(24).fill(1.13),2.3/24]] as const) {
    const size = layout.letterSize([...widths],spacing,r,1.45)
    assert.ok(size<1.45 && size*1.13<spacing*(r-size/2))
  }
})
test('hardware sits on its bridge',()=>{
  for(const b of bridges) {
    const points = polygon(b.outline)
    for(const [seats,r] of [[b.screws,layout.screwSeat],[b.jewels,layout.jewelRadius]] as const)
      for(const [x,y] of seats) assert.ok(inside(points,x,y) && nearest(points,x,y)>r,`${x}, ${y}`)
  }
  const cock = polygon(layout.balanceCock.outline)
  for(const [x,y] of polygon(layout.cockFoot)) assert.ok(inside(cock,x,y))
})
test('the movement keeps its size inside every case',()=>{
  assert.equal(plateRadius*2,27.4)
  for(const w of wheels) assert.ok(Math.hypot(w.x,w.y)+tip(w)<plateRadius)
  assert.ok(Math.hypot(axis.x,axis.y)+balance.rim<plateRadius)
  for(const b of bridges) {
    for(const [x,y] of polygon(b.outline)) assert.ok(Math.hypot(x,y)+bevel<plateRadius)
    for(const [x,y] of b.screws) assert.ok(Math.hypot(x,y)+layout.screwSeat<plateRadius)
    for(const [x,y] of b.jewels) assert.ok(Math.hypot(x,y)+layout.jewelRadius<plateRadius)
  }
  for(const size of sizes) assert.ok(dimensions({size} as Parameters<typeof dimensions>[0]).dialR-.11>plateRadius+.17)
})

const named = (root:T.Object3D,name:string) => root.children.find((o):o is T.Mesh<T.BufferGeometry,T.Material>=>
  o instanceof T.Mesh && o.material.name===name)!
const vertices = (mesh:T.Mesh,name='position') => {
  const data = mesh.geometry.attributes[name]
  return Array.from({length:data.count},(_,i)=>new T.Vector3().fromBufferAttribute(data,i))
}
test('rendered gears keep their tooth phase',()=>{
  const points = vertices(named(build(40).movement,'Yellow goldsatin'))
  for(const w of wheels) for(const [x,y] of layout.toothContour(w.r,w.teeth)) {
    const c = Math.cos(w.phase), s = Math.sin(w.phase)
    assert.ok(points.some(p=>Math.hypot(p.x-w.x-x*c+y*s,p.y-w.y-x*s-y*c)<1e-4))
  }
})
test('shade hugs each screw and bridge jewel',()=>{
  const mesh = build(40).movement.children.find((o):o is T.Mesh=>o instanceof T.Mesh && !!o.geometry.attributes.color)!
  const points = vertices(mesh), colors = mesh.geometry.attributes.color
  for(const b of bridges) for(const [seats,edge] of [[b.screws,layout.screwSeat],[b.jewels,layout.jewelRadius]] as const)
    for(const [x,y] of seats) {
      const near = points.flatMap((p,i)=>{
        const r = Math.hypot(p.x-x,p.y-y)
        return p.z>4.3 && r<1.6 ? [{r,alpha:colors.getW(i)}] : []
      })
      const radii = near.map(p=>p.r)
      assert.ok(Math.min(...radii)<edge && Math.max(...radii)>edge+.15 && Math.max(...radii)<=edge+.25)
      assert.ok(near.some(p=>p.r>edge && p.alpha>.2) && near.every(p=>p.r<Math.max(...radii)-1e-4 || p.alpha===0))
    }
})
test('bevels shade smoothly along curves and break at corners',()=>{
  const {movement,rotor} = build(40), limit = 20*Math.PI/180
  for(const [root,corners] of [[movement,22],[rotor,12]] as const) {
    const mesh = named(root,'Steelbrushed'), points = vertices(mesh), normals = vertices(mesh,'normal')
    const shared = new Map<string,{face:T.Vector3,normal:T.Vector3}[]>()
    const top = new Set<string>()
    points.forEach((p,i)=>{
      const [a,b,c] = points.slice(i-i%3,i-i%3+3), face = b.clone().sub(a).cross(c.clone().sub(a)).normalize()
      if(Math.abs(face.z)>.999) assert.equal(Math.abs(normals[i].z),1)
      const key = p.toArray().map(v=>v.toFixed(4)).join()
      if(face.z>.999) top.add(key)
      if(face.z<.6 || face.z>.8) return
      shared.set(key,[...shared.get(key) ?? [],{face,normal:normals[i]}])
    })
    let sharp = 0
    for(const [key,around] of shared) {
      let corner = false
      for(const a of around) for(const b of around) {
        const turn = a.face.angleTo(b.face)
        if(turn>limit) corner = true
        assert.ok(turn>limit ? a.normal.angleTo(b.normal)>limit*.9 : a.normal.angleTo(b.normal)<.001)
      }
      if(corner && top.has(key)) sharp++
    }
    assert.equal(sharp,corners)
  }
})
test('rotor name is fitted and centered by visible characters',()=>{
  const letters = (brand:string) => {
    draws.length = 0
    build(40,brand)
    return draws.filter(d=>d.font.includes('Georgia'))
  }
  const r = layout.rotor.radius-1.72
  for(const [brand,count] of [['Vellune',7],['MMMMMMMMMMMMMMMMMM',18],['A\u{1F468}\u200D\u{1F469}\u200D\u{1F467}e\u0301',3]] as const) {
    const found = letters(brand), spacing = Math.min(.151,2.3/count)
    assert.equal(found.length,count)
    assert.equal(found.map(d=>d.text).join(''),brand.toUpperCase())
    const size = layout.letterSize(Array(count).fill(.8),spacing,r,1.45)
    assert.ok(found.every(d=>d.font===`bold ${size}px Georgia`))
    // The letters face inward at the bottom, so each is turned half a circle more.
    assert.ok(Math.abs((found[0].angle+found[count-1].angle)/2-2*Math.PI)<1e-9)
    found.slice(1).forEach((d,i)=>assert.ok(Math.abs(found[i].angle-d.angle-spacing)<1e-9))
  }
})
test('the rotor name still prints without Intl.Segmenter',()=>{
  const saved = Intl.Segmenter
  Reflect.deleteProperty(Intl,'Segmenter')
  try {
    draws.length = 0
    build(40,'Vellune')
    assert.equal(draws.filter(d=>d.font.includes('Georgia')).map(d=>d.text).join(''),'VELLUNE')
  } finally { Object.defineProperty(Intl,'Segmenter',{value:saved,configurable:true,writable:true}) }
})
test('bevels replace the grain frame before lights are computed',()=>{
  const shader = {...T.ShaderLib.physical,uniforms:{}}
  named(build(40).movement,'Steelbrushed').material.onBeforeCompile(shader as never,null as never)
  const frame = shader.fragmentShader.indexOf('material.anisotropyT = normalize(cross(normal')
  assert.ok(frame>shader.fragmentShader.indexOf('#include <lights_physical_fragment>'))
  assert.ok(frame<shader.fragmentShader.indexOf('#include <lights_fragment_begin>'))
})
