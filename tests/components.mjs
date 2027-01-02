import { strict as assert } from 'node:assert'
import { mkdir, readFile } from 'node:fs/promises'
import { chromium } from 'playwright'

const results = 'test-results'
await mkdir(results, { recursive: true })
const browser = await chromium.launch({
  channel: process.env.PW_CHANNEL || 'msedge',
  headless: true,
  args: process.platform === 'darwin' ? ['--use-angle=metal', '--enable-webgl', '--enable-gpu'] : []
})

const page = await browser.newPage({ viewport: { width: 1440, height: 940 }, hasTouch: true })
page.setDefaultTimeout(10_000)
const errors = []
page.on('pageerror', error => errors.push(error.message))
page.on('console', message => {
  if (message.type() === 'error' || message.type() === 'warning') errors.push(message.text())
})

const button = name => page.getByRole('button', { name, exact: true })
const click = name => button(name).click()
const slider = name => page.getByRole('slider', { name, exact: true })
async function openSection(name) {
  const heading = page.locator('.sectionHead').filter({ hasText: name })
  if (await heading.getAttribute('aria-expanded') !== 'true') await heading.click()
}

const group=name=>page.getByRole('group',{name,exact:true})
const option=(label,name)=>group(label).getByRole('button',{name,exact:true}).click()
const toggle=name=>page.getByRole('switch',{name,exact:true}).click()
async function capture(name){
  await page.waitForTimeout(650)
  assert.equal(await page.locator('.problem').count(),0)
  await page.screenshot({path:results+'/parts-'+name+'.png'})
}
async function download(label){
  const [file]=await Promise.all([page.waitForEvent('download'),click(label)])
  return readFile(await file.path())
}
try{
  await page.goto(process.env.URL||'http://127.0.0.1:5173/')
  await page.locator('canvas').waitFor()
  await openSection('Movement')
  await click('NH38')
  await openSection('Case & bezel')
  assert.equal(await group('Insert material').count(),0)
  await click('Dive')
  await option('Insert color','Blue')
  await toggle('Two-tone insert')
  await option('Second insert color','Red')
  for(const [material,scale] of [['Ceramic','Elapsed'],['Aluminum','Countdown'],['Sapphire','GMT']]){
    await option('Insert material',material)
    await option('Insert scale',scale)
    await capture(scale)
  }
  await toggle('Crown guards')
  for(const [shape,pos] of [['Vintage',9],['Integrated',3],['Diver',4]]){
    await click(shape)
    await group('Crown position').getByRole('button',{name:new RegExp('^'+pos)}).click()
    await capture(shape)
  }
  await openSection('Dial')
  for(const finish of ['Meteorite','Mother of pearl','Enamel','Skeleton','Aventurine','Waffle']){
    await click(finish)
    await capture('dial-'+finish)
  }
  await openSection('Hands')
  for(const hand of ['Snowflake','Syringe','Skeleton','Cathedral']){
    await click(hand)
    await capture('hands-'+hand)
  }
  await click('Rocket')
  await capture('seconds-Rocket')
  await toggle('Custom hour color')
  await toggle('Custom minute color')
  await openSection('Bracelet')
  for(const style of ['Rubber','NATO','Mesh','Beads of rice']){
    await click(style)
    await slider('Taper').press('End')
    await capture(style)
  }
  await click('Save build')
  await page.getByLabel('Build name').fill('Component study')
  await click('Save to my builds')
  await page.reload()
  await click('My builds')
  await page.getByRole('dialog').getByRole('button',{name:/^Component study/}).click()
  await click('Build summary')
  const {config}=JSON.parse((await download('Export JSON')).toString())
  for(const [key,value] of Object.entries({movement:'NH38',insertColor:'#1254a0',insertSecond:'#ae1822',insertScale:'GMT',insertMaterial:'Sapphire',caseShape:'Diver',crownPosition:4,crownGuards:true,finish:'Waffle',hands:'Cathedral',secondHand:'Rocket',bracelet:'Beads of rice',taper:6}))assert.equal(config[key],value,key)
  for(const k of ['hourColor','minuteColor'])assert.match(config[k],/^#[a-f0-9]{6}$/i)
  await click('Close')
  const png=await download('Export PNG')
  assert.equal(Math.max(png.readUInt32BE(16),png.readUInt32BE(20)),3200)
  await page.setViewportSize({width:390,height:844})
  for(const name of ['Case & bezel','Hands','Dial','Bracelet']){
    await openSection(name)
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),390)
    assert.deepEqual(await page.locator('.choices button').evaluateAll(bs=>bs.filter(b=>b.scrollWidth>b.clientWidth+1).map(b=>b.textContent)),[])
    await capture('mobile-'+name)
  }
  assert.deepEqual(errors,[])
  console.log('Component controls, reload, exports and mobile passed')
}catch(error){
  console.error(errors.slice(0,3))
  await page.screenshot({path:results+'/parts-failure.png'})
  throw error
}finally{await browser.close()}
