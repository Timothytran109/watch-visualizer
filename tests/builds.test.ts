import test from 'node:test'
import assert from 'node:assert/strict'
import { starter, blankParts, total, toFile, parseFile, readBuild } from '../src/builds.ts'
import { presets, randomDesign, initial, sizes } from '../src/config.ts'
import { dimensions } from '../src/watch/shared.ts'

test('all presets and randomized builds round trip',()=>{
  for(const b of presets)assert.deepEqual(parseFile(toFile({...starter,...b})),{...starter,...b})
  for(let i=0;i<50;i++)readBuild({...starter,config:randomDesign(initial)})
})
test('reject malformed, out-of-range and unversioned designs',()=>{
  for(const patch of [{movement:'unknown'},{lume:4},{dial:'coffee'},{date:-1},{size:45},{brand:'x'.repeat(25)},{weekday:'SATURDAY'}]){
    assert.throws(()=>readBuild({...starter,config:{...initial,...patch}}))
  }
  assert.throws(()=>parseFile(JSON.stringify(starter)))
  assert.throws(()=>parseFile('null'))
})
test('parts require safe links and sum to cents',()=>{
  const parts=blankParts()
  parts[0].price='12.34'
  parts[1].price='0.56'
  assert.equal(total(parts),12.90)
  parts[2].url='javascript:void(0)'
  assert.throws(()=>readBuild({...starter,parts}))
  parts[2].url='https://example.com'
  assert.deepEqual(readBuild({...starter,parts}).parts,parts)
})
test('dimension stack and lug positions scale for all sizes',()=>{
  for(const size of sizes){
    const d=dimensions({...initial,size})
    assert.equal(2*d.r,size)
    assert.ok(d.dialR<d.crystalR&&d.crystalR<d.r&&d.r<d.pinY&&d.pinY<d.lugY)
  }
})
