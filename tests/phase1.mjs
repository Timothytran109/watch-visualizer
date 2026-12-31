import { strict as assert } from 'node:assert'
import { mkdir,readFile } from 'node:fs/promises'
import { chromium } from 'playwright'

const baseline = process.argv.includes('--baseline')
const dir = 'test-results/'+(baseline?'before':'after')
await mkdir(dir,{recursive:true})
const browser = await chromium.launch({
  channel:process.env.PW_CHANNEL||'msedge',
  args:process.platform==='darwin'?['--use-angle=metal','--enable-webgl','--enable-gpu']:[]
})
const page = await browser.newPage({viewport:{width:1440,height:940}})
page.setDefaultTimeout(10000)
const errors=[]
page.on('pageerror',e=>errors.push(e.message))
page.on('console',m=>{if(['warning','error'].includes(m.type()))errors.push(m.text())})
const button=name=>page.getByRole('button',{name,exact:true})
const click=name=>button(name).click()
const canvas=page.locator('canvas')
const section=async name=>{
  const heading=page.locator('.sectionHead').filter({hasText:name})
  if(await heading.getAttribute('aria-expanded')!=='true')await heading.click()
}
const capture=async name=>{
  await page.waitForTimeout(1200)
  assert.equal(await page.locator('.problem').count(),0)
  await page.screenshot({path:dir+'/'+name+'.png'})
}
const view=async name=>{
  await click('Camera views')
  await page.locator('.camera button').filter({hasText:name}).click()
}
const preset=async name=>{
  await click('Choose preset')
  await page.locator('.presets button').filter({hasText:name}).click()
}
const compareFrames=async moving=>{
  await page.waitForTimeout(2000)
  const a=await canvas.screenshot()
  await page.waitForTimeout(1400)
  const b=await canvas.screenshot()
  assert.equal(!a.equals(b),moving,'expected live motion or a stationary photography pose')
}
try{
  await page.goto(process.env.URL||'http://127.0.0.1:5173/')
  await canvas.waitFor()
  await page.evaluate(()=>document.fonts.ready)
  if(!baseline){
    assert.equal(await button('Display time').getAttribute('aria-pressed'),'true')
    await compareFrames(true)
  }
  await click('Display time')
  await click('Photography · 10:10')
  await click('Reset camera')
  if(!baseline)await compareFrames(false)
  await capture('studio')
  await preset('Emerald Open Heart')
  await section('Movement')
  await view('Macro')
  await capture('open')
  const heart=page.getByRole('switch',{name:'Open heart'})
  await heart.click()
  await capture('closed')
  await heart.click()
  for(const name of ['Front','Side','Back','Bracelet','Perspective']){
    await view(name)
    await capture(name)
  }
  await click('Lighting')
  for(const label of ['Daylight','Dark studio','Darkness','Studio']){
    await page.getByLabel('Environment',{exact:true}).selectOption({label})
    if(label!=='Studio')await capture(label)
  }
  await click('Lighting')
  await page.setViewportSize({width:390,height:844})
  await section('Movement')
  await heart.scrollIntoViewIfNeeded()
  await capture('mobile')
  await page.setViewportSize({width:1440,height:940})
  if(!baseline){
    await preset('Celestial Blue')
    await section('Dial')
    await view('Macro')
    for(const name of ['Stardust','Frost','Stone']){
      await click(name)
      assert.equal(await button(name).getAttribute('aria-pressed'),'true')
      await capture(name)
    }
    await section('Case & bezel')
    const rings=page.getByRole('group',{name:'Chapter ring'})
    for(const name of ['Original','Silver','Black','Blue']){
      const choice=rings.getByRole('button',{name,exact:true})
      await choice.click()
      assert.equal(await choice.getAttribute('aria-pressed'),'true')
      await capture('ring-'+name)
    }
    await click('Save build')
    await page.getByLabel('Build name').fill('Phase one')
    await click('Save to my builds')
    await page.reload()
    await click('My builds')
    await page.getByRole('dialog').getByRole('button',{name:/^Phase one/}).click()
    await click('Build summary')
    const [file]=await Promise.all([page.waitForEvent('download'),click('Export JSON')])
    const config=JSON.parse(await readFile(await file.path(),'utf8')).config
    assert.equal(config.chapterRing,'Blue')
    assert.equal(config.finish,'Stone')
    await click('Close')
    await click('Display time')
    await click('Photography · 10:10')
    await click('Reset camera')
    await page.setViewportSize({width:390,height:844})
    await section('Dial')
    await button('Frost').scrollIntoViewIfNeeded()
    await capture('mobile-parts')
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),390)
  }
  assert.deepEqual(errors,[])
  console.log(dir+' passed')
} catch(e){
  console.error(errors.slice(0,2))
  await page.screenshot({path:dir+'/failure.png'})
  throw e
} finally {await browser.close()}
