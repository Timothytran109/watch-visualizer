import { chromium } from 'playwright'
import { strict as assert } from 'node:assert'
import { mkdir, readFile } from 'node:fs/promises'

const dir='test-results'
await mkdir(dir,{recursive:true})
const browser=await chromium.launch({
  channel:process.env.PW_CHANNEL||'chrome',headless:true,
  args:process.platform==='darwin'?['--use-angle=metal','--enable-webgl','--enable-gpu']:[]
})
const p=await browser.newPage({viewport:{width:1440,height:940},hasTouch:true})
p.setDefaultTimeout(6500)
const errors=[]
p.on('console',m=>{if(['error','warning'].includes(m.type()))errors.push(m.text().slice(0,350))})
p.on('pageerror',e=>errors.push(e.message))
const btn=name=>p.getByRole('button',{name,exact:true})
const click=name=>btn(name).click()
const section=name=>p.locator('.sectionHead').filter({hasText:name}).click()
const output=async(name,wait=650)=>{
  await p.waitForTimeout(wait)
  await p.screenshot({path:dir+'/'+name+'.png'})
}
const view=async name=>{await click('Camera views');await p.locator('.camera button').filter({hasText:name}).click()}
const save=async(name,type)=>{
  const result=p.waitForEvent('download')
  await click(name)
  const file=await result
  await file.saveAs(dir+'/build.'+type)
  return readFile(dir+'/build.'+type)
}
try{
  await p.goto(process.env.URL||'http://127.0.0.1:5173/')
  await p.locator('canvas').waitFor()
  await p.evaluate(()=>document.fonts.ready)
  await output('studio')
  assert.equal(await p.locator('.problem').count(),0)
  assert.deepEqual(errors,[])
  await click('Forest');await click('Matte')
  await click('Undo')
  assert.equal(await btn('Sunburst').getAttribute('aria-pressed'),'true')
  await click('Redo')
  assert.equal(await btn('Matte').getAttribute('aria-pressed'),'true')
  await section('Movement')
  await click('NH38')
  await output('nh38')
  await p.getByRole('switch',{name:'Open heart'}).click()
  await click('Build summary')
  await click('Parts list & costs')
  await p.getByLabel('Movement price').fill('42.50')
  await p.getByLabel('Movement link').fill('https://example.org/movement')
  await click('Apply to build')
  const config=JSON.parse(String(await save('Export JSON','json')))
  assert.equal(config.config.movement,'NH38')
  assert.equal(config.config.openHeart,false)
  assert.equal(config.parts[1].price,'42.50')
  await click('Close')
  await click('Save build')
  await p.getByLabel('Build name').fill('Forest test')
  await click('Save to my builds')
  await p.reload()
  await click('My builds')
  await click('Duplicate')
  assert.equal(await p.locator('.saved').count(),2)
  await btn('Rename').first().click()
  await p.getByLabel('Build name').fill('Second')
  await click('Rename')
  await p.locator('.load').filter({hasText:'Second'}).click()
  assert.match(await p.locator('.metadata').innerText(),/NH38/)
  await click('My builds')
  await p.locator('input[type=file]').setInputFiles(dir+'/build.json')
  await p.locator('dialog').waitFor({state:'hidden'})
  assert.match(await p.locator('.metadata').innerText(),/NH38/)
  await click('Reset design');await click('Restore defaults')
  const png=await save('Export PNG','png')
  assert.equal(png.readUInt32BE(16),3200)
  console.log('Persistence, history, costs, import and export passed')
  await p.setViewportSize({width:1110,height:780})
  for(const name of ['Front','Side','Back','Macro','Bracelet']){
    await view(name)
    await output(name,1050)
  }
  await click('Reset camera')
  await click('Zoom in')
  assert.equal(await btn('Reset camera').innerText(),'115%')
  await click('Zoom out')
  await click('Auto rotate')
  await p.mouse.move(380,350)
  await p.mouse.down()
  await p.mouse.move(550,380,{steps:5})
  await p.mouse.up()
  assert.equal(await btn('Auto rotate').getAttribute('aria-pressed'),'false')
  await click('Display time')
  await p.getByRole('switch',{name:'Live local time'}).click()
  await click('Photography · 10:10')
  await click('Reset camera')
  await click('Exploded view')
  await output('exploded',1050)
  await click('Reassemble')
  await click('Lighting')
  for(const env of ['Daylight','Overcast','Warm indoor','Golden hour','Dark studio','Darkness']){
    await p.getByLabel('Environment',{exact:true}).selectOption({label:env})
    if(['Daylight','Dark studio','Darkness'].includes(env)){
      await click('Close lighting');await output(env,920);await click('Lighting')
    }
  }
  await click('Reset lighting');await click('Close lighting')
  console.log('Camera, time and lights passed')
  for(const name of ['Glacier','Atlantic','Heritage','Midnight','Emerald']){
    await click('Choose preset')
    await p.locator('.presets button').filter({hasText:name}).click()
    await output(name)
  }
  await section('Crystal');await click('Double dome')
  await section('Case & bezel');await click('41 mm')
  await click('Choose preset');await p.locator('.presets button').filter({hasText:'Champagne'}).click()
  await section('Crystal');await p.getByRole('switch',{name:'Date magnifier'}).click()
  await output('lens')
  await click('Reset design');await click('Restore defaults')
  await section('Dial')
  await p.setViewportSize({width:390,height:844})
  await output('mobile')
  await btn('Navy').tap()
  assert.equal(await btn('Navy').getAttribute('aria-pressed'),'true')
  assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),390)
  assert.deepEqual(errors,[])
  console.log('Preset, material and mobile checks passed. No console errors or warnings.')
} catch(error){
  await p.screenshot({path:dir+'/failure.png'})
  console.log(errors.slice(0,2))
  throw error
} finally {await browser.close()}
