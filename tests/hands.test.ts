import { registerHooks } from 'node:module'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { hands, initial, sizes } from '../src/config.ts'
import { dimensions } from '../src/watch/shared.ts'

// Build the real meshes in Node. The app omits file extensions and draws text on a canvas.
registerHooks({resolve:(name,context,next)=>
  next(name.startsWith('.') && context.parentURL?.includes('/src/') && !/\.\w+$/.test(name) ? name+'.ts' : name,context)})
const ctx = new Proxy({createRadialGradient:()=>({addColorStop:()=>{}})} as Record<string,unknown>,{get:(o,k:string)=>o[k] ?? (()=>{}),set:()=>true})
Object.assign(globalThis,{document:{createElement:()=>({getContext:()=>ctx})}})
const { createHands, rocketBody, rocketHull, rocketOutline } = await import('../src/watch/hands.ts')
const materials = {metal:()=>new T.MeshStandardMaterial()} as never

function bounds(hand:T.Object3D) {
  const box = new T.Box3()
  hand.traverse(o=>{
    if(o instanceof T.Mesh && !(o.material as T.Material).transparent) box.expandByObject(o)
  })
  return box
}

test('the rocket seconds hand keeps its supplier length, clears the minute hand and stays inside the dial',()=>{
  for(const size of sizes) for(const style of hands) {
    const c = {...initial,size,hands:style,secondHand:'Rocket' as const}
    const d = dimensions(c as never)
    const {root} = createHands(c,d,materials)
    const [,minute,second] = root.children
    const box = bounds(second)
    assert.ok(Math.abs(box.max.y-13.5)<.03,`${size} ${box.max.y}`)
    assert.ok(Math.abs(box.min.y+4.12)<.03,`${size} ${box.min.y}`)
    // The rocket sits beyond the center cap, so compare only the head with the minute hand.
    const head = new T.Box3()
    let radius = 0
    second.traverse(o=>{
      if(!(o instanceof T.Mesh) || (o.material as T.Material).transparent) return
      const p = o.geometry.getAttribute('position')
      for(let i=0;i<p.count;i++) radius = Math.max(radius,Math.hypot(p.getX(i),p.getY(i)))
      for(let i=0;i<p.count;i++) if(p.getY(i)>11.3) head.expandByPoint(new T.Vector3(p.getX(i),p.getY(i),p.getZ(i)+second.position.z))
    })
    assert.ok(radius<d.dialR,`${size} ${radius}`)
    assert.ok(Math.abs(head.max.x-head.min.x-3.93)<.05 && Math.abs(head.max.y-head.min.y-2.02)<.2,`${size}`)
    assert.ok(head.min.z>bounds(minute).max.z,`${size} ${style} ${head.min.z} ${bounds(minute).max.z}`)
  }
})

test('the rocket outlines never cross themselves',()=>{
  const side = (a:T.Vector2,b:T.Vector2,c:T.Vector2)=>Math.sign((b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x))
  for(const points of [rocketOutline(rocketHull,5,0),...[0,.03,-.06].map(grow=>rocketOutline(rocketBody,rocketBody.length,0,grow))]) {
    const n = points.length
    for(let i=0;i<n;i++) for(let j=i+2;j<n;j++) {
      if(!i && j===n-1) continue
      const a = points[i], b = points[i+1], c = points[j], d = points[(j+1)%n]
      assert.ok(side(a,b,c)*side(a,b,d)>=0 || side(c,d,a)*side(c,d,b)>=0,`${i} ${j}`)
    }
  }
})
