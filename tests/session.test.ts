import { strict as assert } from 'node:assert'
import { existsSync, readFileSync } from 'node:fs'
import { test } from 'node:test'
import { backdrop, defaultLight, environments, newSession, qualities, views } from '../src/session.ts'

// Every package reached from a source file, through any static or dynamic import.
function packages(entry:URL){
  const found=new Set<string>(), seen=new Set<string>()
  const visit=(file:URL)=>{
    if(seen.has(file.href))return
    seen.add(file.href)
    const source=readFileSync(file,'utf8')
    for(const [,name] of source.matchAll(/(?:\bfrom|\bimport)\s*\(?\s*['"]([^'"]+)['"]/g)){
      if(!name.startsWith('.')){found.add(name);continue}
      const next=['','.ts','.tsx'].map(end=>new URL(name+end,file)).find(url=>existsSync(url))
      assert.ok(next,`${name} imported by ${file.pathname}`)
      visit(next)
    }
  }
  visit(entry)
  return [...found]
}
const fromThree=(name:string)=>name==='three'||name.startsWith('three/')

test('session options load without Three.js',()=>{
  const source=(path:string)=>packages(new URL('../src/'+path,import.meta.url))
  assert.ok(source('scene/studio.ts').some(fromThree),'the import walk finds Three.js')
  assert.deepEqual(source('session.ts'),[])
})

test('session lists and defaults are unchanged',()=>{
  assert.deepEqual(environments,['Studio','Daylight','Overcast','Warm indoor','Golden hour','Dark studio','Darkness'])
  assert.deepEqual(views,['Perspective','Front','Side','Back','Macro','Bracelet'])
  assert.deepEqual(qualities,['Performance','Balanced','Ultra'])
  assert.deepEqual(newSession,{
    light:{environment:'Studio',intensity:1,exposure:1,angle:135,rotation:0,background:''},
    view:'Perspective',auto:false,explode:0,time:'10:10',live:true,quality:'Balanced'
  })
  assert.equal(newSession.light,defaultLight)
  assert.deepEqual(environments.map(backdrop),['#e9e8e4','#e0e6eb','#d2d6d8','#d6c5b0','#cfad8a','#25292f','#050709'])
})
