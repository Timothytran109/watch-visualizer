import test from 'node:test'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { deflateRawSync, inflateRawSync } from 'node:zlib'
import { blankParts, starter, type Build } from '../src/builds.ts'
import { initial, presets, type Config } from '../src/config.ts'
import { decodeShare, encodeShare, shareCode, shareLimit, shareUrl } from '../src/share.ts'
import { clearDraft, draftKey, loadDraft, saveDraft } from '../src/draft.ts'

const artwork='data:image/png;base64,iVBORw0KGgoAAAANSUhEUg=='
const every:Required<Config>={
  ...initial,insertColor:'#eb730c',insertSecond:'#134084',insertMaterial:'Sapphire',insertScale:'GMT',
  hourColor:'#09aacc',minuteColor:'#ffd900',crownPosition:4,crownGuards:true,taper:0,chapterRing:'Blue',
  secondHand:'Rocket',caseShape:'Integrated',gmtOffset:-7,manualSecondary:'',artwork,artScale:.5,artRotation:-90
}
const {artwork:_a,artScale:_s,artRotation:_r,...shared}=every
const priced=blankParts()
priced[0]={...priced[0],price:'123.45',url:'https://example.com/private-case'}
const full:Build={name:'Été 時計 ⌚',config:every,parts:priced,nh38DialDiameterMm:28.5}

const pack=(text:string|Buffer)=>deflateRawSync(text).toString('base64url')
const payload=(patch:object)=>pack(JSON.stringify({v:1,name:'Test',config:initial,...patch}))
const message=/share link is damaged or not supported/
const rejects=(code:string)=>assert.rejects(decodeShare(code),message)

test('every preset survives a share link',async()=>{
  for(const preset of presets){
    const code=await encodeShare({...starter,...preset})
    assert.match(code,/^[A-Za-z0-9_-]+$/)
    assert.deepEqual(await decodeShare(code),{...preset,parts:blankParts()})
  }
})

test('every optional setting survives and the build is not changed',async()=>{
  const before=structuredClone(full)
  const decoded=await decodeShare(await encodeShare(full))
  assert.deepEqual(full,before)
  assert.deepEqual(decoded,{name:full.name,config:shared,parts:blankParts()})
})

test('private fields and the dial image are not in the payload',async()=>{
  const config={...every,price:'123.45',url:'https://example.com/private-case',nh38DialDiameterMm:28.5}
  const raw=inflateRawSync(Buffer.from(await encodeShare({...full,config}),'base64url')).toString()
  const data=JSON.parse(raw)
  assert.deepEqual(Object.keys(data).sort(),['config','name','v'])
  assert.deepEqual(data.config,shared)
  assert.doesNotMatch(raw,/artwork|artScale|artRotation|parts|123\.45|private-case|nh38DialDiameterMm|data:image/)
})

test('the longest valid text stays well inside the limit',async()=>{
  const text=(length:number,start:number)=>String.fromCharCode(...Array.from({length},(_,i)=>start+i*37))
  const build={...full,name:text(48,0x4e00),config:{...every,brand:text(24,0x5e00),secondary:text(24,0x6e00),manualSecondary:text(24,0x7e00)}}
  const code=await encodeShare(build)
  assert.ok(code.length<shareLimit/2,String(code.length))
  assert.equal((await decodeShare(code)).name,build.name)
})

test('artwork, private fields and unknown keys in a link are dropped',async()=>{
  const code=payload({
    config:{...initial,artwork,artScale:9,artRotation:'x',extra:1},
    parts:priced,nh38DialDiameterMm:28.5,id:'x',extra:true
  })
  assert.deepEqual(await decodeShare(code),{name:'Test',config:initial,parts:blankParts()})
})

test('reject damaged and truncated codes',async()=>{
  const code=await encodeShare(starter)
  for(const bad of ['','A','!!!!','a b','AAAA',code+'=',code+'&x=1',code+'\n','%23'+code,'é'.repeat(8)])await rejects(bad)
  for(let length=1;length<code.length-2;length+=7)await rejects(code.slice(0,length))
  await rejects(pack('not json'))
  await rejects(pack(Buffer.from([0x22,0xff,0xfe,0x22])))
  await rejects(pack(''))
})

test('reject codes over the limit and output over the cap',async()=>{
  // This code is valid apart from its length, so only the length check can reject it.
  const noise=Array.from({length:120},(_,i)=>createHash('sha256').update(String(i)).digest('hex')).join('')
  const long=payload({noise})
  assert.ok(long.length>shareLimit&&inflateRawSync(Buffer.from(long,'base64url')).length<16384)
  await rejects(long)
  assert.equal((await decodeShare(payload({noise:noise.slice(0,1000)}))).name,'Test')
  const padded=(length:number)=>pack(JSON.stringify({v:1,name:'Test',config:initial}).padEnd(length))
  assert.equal((await decodeShare(padded(16384))).name,'Test')
  await rejects(padded(16385))
  const bomb=padded(2_000_000)
  assert.ok(bomb.length<=shareLimit,String(bomb.length))
  await rejects(bomb)
})

test('reject wrong versions, shapes and settings',async()=>{
  for(const v of [undefined,null,0,2,'1',true])await rejects(payload({v}))
  for(const text of ['null','[]','1','"x"','{}','{"v":1}'])await rejects(pack(text))
  for(const name of [undefined,'',' ',5,'x'.repeat(49)])await rejects(payload({name}))
  for(const config of [undefined,null,[],'x',{},{...initial,size:45},{...initial,dial:'red'},{...initial,brand:'x'.repeat(25)},{...initial,gmtOffset:99}])
    await rejects(payload({config}))
})

test('share addresses use only the hash',()=>{
  assert.equal(shareCode('#d=abc_-1'),'abc_-1')
  assert.equal(shareCode('#d='),'')
  for(const hash of ['','#','#d','#x=abc','d=abc','?d=abc','#D=abc'])assert.equal(shareCode(hash),null)
  for(const base of ['https://example.com/app/','https://example.com/app/?a=1&b=2','https://example.com/app/?a=1#d=old','https://example.com/app/#'])
    assert.equal(shareUrl('abc_-1',base),'https://example.com/app/#d=abc_-1')
  assert.equal(shareCode(new URL(shareUrl('abc_-1','http://127.0.0.1:5173/')).hash),'abc_-1')
})

function memory():Storage{
  const items=new Map<string,string>()
  return {
    get length(){return items.size},clear:()=>items.clear(),key:i=>[...items.keys()][i]??null,
    getItem:k=>items.get(k)??null,setItem:(k,v)=>{items.set(k,v)},removeItem:k=>{items.delete(k)}
  }
}

test('a draft keeps the whole build and leaves other keys alone',()=>{
  const storage=memory()
  storage.setItem('vellune:collection:1','[]')
  assert.equal(loadDraft(storage),null)
  assert.equal(saveDraft(full,storage),true)
  assert.deepEqual(loadDraft(storage),full)
  clearDraft(storage)
  assert.equal(loadDraft(storage),null)
  assert.equal(storage.getItem('vellune:collection:1'),'[]')
})

test('a damaged draft is ignored',()=>{
  const storage=memory()
  for(const text of ['','{','null','[]','{"version":2}',JSON.stringify({version:1,...starter,config:{...initial,size:45}})]){
    storage.setItem(draftKey,text)
    assert.equal(loadDraft(storage),null)
  }
})

test('blocked or full storage never throws',()=>{
  const fail=()=>{throw new DOMException('Refused','QuotaExceededError')}
  const check=(storage?:Storage)=>{
    assert.equal(loadDraft(storage),null)
    assert.equal(saveDraft(starter,storage),false)
    assert.doesNotThrow(()=>clearDraft(storage))
  }
  check({...memory(),getItem:fail,setItem:fail,removeItem:fail})
  const original=Object.getOwnPropertyDescriptor(globalThis,'localStorage')
  Object.defineProperty(globalThis,'localStorage',{configurable:true,get:fail})
  try{check()}
  finally{
    if(original)Object.defineProperty(globalThis,'localStorage',original)
    else Reflect.deleteProperty(globalThis,'localStorage')
  }
})
