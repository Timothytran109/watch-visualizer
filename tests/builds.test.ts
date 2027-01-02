import test from 'node:test'
import assert from 'node:assert/strict'
import { starter, blankParts, total, toFile, parseFile, readBuild } from '../src/builds.ts'
import { presets, randomDesign, initial, sizes, gmtAngle, hasDate, dialLabel } from '../src/config.ts'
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

test('version 1 accepts omitted style fields and rejects malformed overrides',()=>{
  const legacy=parseFile(toFile(starter))
  assert.equal(legacy.config.caseShape,undefined)
  assert.equal(legacy.config.gmtOffset,undefined)
  for(const caseShape of [null,'Square',1,false])assert.throws(()=>readBuild({...starter,config:{...initial,caseShape}}),/case shape/)
  for(const gmtOffset of [null,'1',-13,15,1.5,NaN])assert.throws(()=>readBuild({...starter,config:{...initial,gmtOffset}}),/GMT/)
  for(const gmtOffset of [-12,0,14]){
    const build={...starter,config:{...initial,caseShape:'Octagonal' as const,movement:'NH34' as const,gmtOffset}}
    assert.deepEqual(parseFile(toFile(build)),build)
  }
})

test('Seconds hand style is optional and survives a round trip',()=>{
  assert.equal(readBuild(starter).config.secondHand,undefined)
  for(const secondHand of [null,'Comet',1,false])assert.throws(()=>readBuild({...starter,config:{...initial,secondHand}}),/seconds hand/)
  const build={...starter,config:{...initial,secondHand:'Rocket' as const}}
  assert.deepEqual(parseFile(toFile(build)),build)
})

test('GMT turns clockwise once per day relative to the displayed time',()=>{
  assert.equal(gmtAngle(21600),-Math.PI/2)
  assert.equal(gmtAngle(36000,2),-Math.PI)
  assert.equal(gmtAngle(0,-6),Math.PI/2)
  assert.equal(gmtAngle(86400),-2*Math.PI)
})

test('hand-wound defaults and calendar visibility follow the selected movement',()=>{
  const manual={...initial,movement:'Manual' as const}
  assert.equal(dialLabel(manual),'HAND-WOUND')
  assert.equal(dialLabel({...manual,secondary:' Automatic '}),'HAND-WOUND')
  const custom={...manual,manualSecondary:'MY BUILD'}
  assert.equal(dialLabel(custom),'MY BUILD')
  assert.equal(dialLabel({...custom,movement:'NH35'}),'AUTOMATIC')
  assert.equal(parseFile(toFile({...starter,config:custom})).config.manualSecondary,'MY BUILD')
  for(const manualSecondary of [null,123,'x'.repeat(25)])assert.throws(()=>readBuild({...starter,config:{...manual,manualSecondary}}),/manual dial text/)
  assert.equal(dialLabel({...manual,secondary:'CUSTOM'}),'CUSTOM')
  for(const movement of ['NH35','NH36','NH34','NH38','Manual'] as const){
    assert.equal(hasDate({...initial,movement}),['NH35','NH36','NH34'].includes(movement))
  }
})

test('chapter ring is optional for legacy designs and strictly validated when supplied',()=>{
  assert.equal(parseFile(toFile(starter)).config.chapterRing,undefined)
  for(const chapterRing of ['Black','Silver','Blue','Original'] as const){
    const build={...starter,config:{...initial,chapterRing}}
    assert.deepEqual(parseFile(toFile(build)),build)
  }
  for(const chapterRing of [null,0,'Gold',{},false]){
    assert.throws(()=>readBuild({...starter,config:{...initial,chapterRing}}),/chapter ring/)
  }
})

test('component overrides survive version 1 files without changing older builds',()=>{
  const custom={...starter,config:{...initial,bezel:'Dive',insertColor:'#eb730c',insertSecond:'#134084',
    insertMaterial:'Sapphire',insertScale:'GMT',caseShape:'Integrated',crownGuards:true,crownPosition:4,
    hands:'Cathedral',hourColor:'#09aacc',minuteColor:'#ffd900',finish:'Mother of pearl',bracelet:'Beads of rice',taper:0} as const}
  assert.deepEqual(parseFile(toFile(custom)),custom)
  assert.deepEqual(parseFile(toFile(starter)),starter)
  for(const [key,bad] of Object.entries({
    insertColor:['#abc','red',null],insertSecond:['url(x)',false],insertScale:['Hours'],insertMaterial:['Steel'],
    hourColor:[5],minuteColor:['#00000000'],crownPosition:[0,'3',12],crownGuards:[1,'true'],taper:[-1,7,1.2,null]
  }))for(const v of bad)assert.throws(()=>readBuild({...starter,config:{...initial,[key]:v}}),/Invalid setting/)
})
