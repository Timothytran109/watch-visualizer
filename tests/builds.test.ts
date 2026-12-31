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

const nh38={...starter,config:{...initial,movement:'NH38' as const}}
test('legacy version 1 builds leave the example diameter unset',()=>{
  for(const build of [nh38,...presets.map(p=>({...starter,...p}))]){
    const legacy=JSON.stringify({version:1,name:build.name,config:build.config,parts:build.parts})
    const loaded=parseFile(legacy)
    assert.equal(loaded.nh38DialDiameterMm,undefined)
    assert.equal('nh38DialDiameterMm' in JSON.parse(toFile(loaded)),false)
  }
})
test('NH38 diameters round trip through validation and version 1 files',()=>{
  for(const nh38DialDiameterMm of [1,1.01,28.3,28.5,29.15,32.03,59.99,60]){
    const build={...nh38,nh38DialDiameterMm}
    assert.deepEqual(readBuild(build),build)
    assert.deepEqual(parseFile(toFile(build)),build)
  }
})
test('reject invalid diameters instead of silently discarding or coercing them',()=>{
  for(const nh38DialDiameterMm of [null,'29.15',true,[],{},NaN,Infinity,-Infinity,-1,0,.99,28.501,60.01]){
    const build={...nh38,nh38DialDiameterMm}
    assert.throws(()=>readBuild(build),String(nh38DialDiameterMm))
    assert.throws(()=>parseFile(JSON.stringify({version:1,...build})),String(nh38DialDiameterMm))
  }
})

test('imported artwork must use bounded embedded PNG data',()=>{
  for(const artwork of ['https://example.com/image.png','data:image/svg+xml;base64,AAA',null,42,'data:image/png;base64,iVBORw0KGgo'+'x'.repeat(1500000)]){
    assert.throws(()=>readBuild({...starter,config:{...initial,artwork}}),/Invalid dial artwork/)
  }
})
