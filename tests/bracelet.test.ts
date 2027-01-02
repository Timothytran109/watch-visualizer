import test from 'node:test'
import assert from 'node:assert/strict'
import { registerHooks } from 'node:module'
import * as T from 'three'
import { caseShapes, initial, sizes, straps } from '../src/config.ts'
import { dimensions } from '../src/watch/shared.ts'

// Build the real meshes in Node. The app omits file extensions and draws text on a canvas.
registerHooks({resolve:(name,context,next)=>
  next(name.startsWith('.') && context.parentURL?.includes('/src/') && !/\.\w+$/.test(name) ? name+'.ts' : name,context)})
const ctx = new Proxy({measureText:()=>({width:80})} as Record<string,unknown>,{get:(o,k:string)=>o[k] ?? (()=>{}),set:()=>true})
Object.assign(globalThis,{document:{createElement:()=>({getContext:()=>ctx})}})
const { createBracelet, wristPath } = await import('../src/watch/bracelet.ts')
const { createCase } = await import('../src/watch/case.ts')
const materials = {metal:()=>new T.MeshStandardMaterial()} as never
const at = (size:number) => dimensions({...initial,size} as never)
const caseback = -7.8

test('the strap loop is nearly round at every size',()=>{
  for(const size of sizes) for(const bracelet of straps) {
    const {root} = createBracelet({...initial,size,bracelet},at(size),materials)
    const box = new T.Box3().setFromObject(root,true)
    const ratio = (3.35-box.min.z)/(box.max.y-box.min.y)
    assert.ok(ratio>.85 && ratio<1.05,`${size} ${bracelet} ${ratio.toFixed(3)}`)
  }
})

test('the wrist path is smooth and bends one way from lug to clasp',()=>{
  for(const size of sizes) for(const soft of [true,false]) {
    const path = wristPath(at(size),soft)
    const angles = Array.from({length:101},(_,i)=>{
      const t = path.getTangent(i/100)
      return Math.atan2(t.z,t.y)
    }).map(a=>a>0 ? a-2*Math.PI : a)
    for(let i=1;i<angles.length;i++) {
      const turn = angles[i-1]-angles[i]
      assert.ok(turn>-.002 && turn<.09,`${size} ${soft} ${i} ${turn}`)
    }
  }
})

test('every case shape arches down to the caseback plane',()=>{
  for(const size of sizes) for(const caseShape of caseShapes) {
    const d = at(size)
    const {root} = createCase({...initial,size,caseShape},d,materials)
    root.updateMatrixWorld(true)
    let tip = 0
    const v = new T.Vector3()
    root.traverse(o=>{
      if(!(o instanceof T.Mesh)) return
      const p = o.geometry.getAttribute('position')
      for(let i=0;i<p.count;i++) {
        v.fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld)
        if(v.y>d.r+2) tip = Math.min(tip,v.z)
      }
    })
    assert.ok(Math.abs(tip-caseback)<.5,`${size} ${caseShape} ${tip}`)
    // The strap starts between the top and bottom of the lug tip.
    for(const soft of [true,false]) {
      const z = wristPath(d,soft).getPoint(0).z
      assert.ok(z<-2.9 && z>tip+1,`${size} ${caseShape} ${z}`)
    }
  }
})
