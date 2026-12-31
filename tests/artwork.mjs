import { chromium } from 'playwright'
import { strict as assert } from 'node:assert'
import { mkdir, readFile } from 'node:fs/promises'

await mkdir('test-results',{recursive:true})
const browser=await chromium.launch({
  channel:process.env.PW_CHANNEL||'msedge',headless:true,
  args:process.platform==='darwin'?['--use-angle=metal','--enable-webgl','--enable-gpu']:[]
})
try {
  const p=await browser.newPage({viewport:{width:1440,height:940}})
  p.setDefaultTimeout(12000)
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,200))})
  const button=name=>p.getByRole('button',{name,exact:true})
  const exportBuild=async()=>{
    await button('Build summary').click()
    const [download]=await Promise.all([p.waitForEvent('download'),button('Export JSON').click()])
    const json=await readFile(await download.path())
    await button('Close').click()
    return json
  }
  await p.goto(process.env.URL||'http://127.0.0.1:5173/')
  const png=await p.evaluate(()=>{
    const canvas=document.createElement('canvas')
    canvas.width=canvas.height=512
    const ctx=canvas.getContext('2d')
    ctx.translate(256,256)
    ctx.strokeStyle='#014c57'
    ctx.lineWidth=6
    for(let i=0;i<24;i++){
      ctx.rotate(Math.PI/12)
      ctx.beginPath()
      ctx.ellipse(0,0,180,99,0,0,Math.PI*2)
      ctx.stroke()
    }
    return canvas.toDataURL('image/png').split(',')[1]
  })
  await p.locator('.options input[type=file]').setInputFiles({
    name:'rosette.png',mimeType:'image/png',buffer:Buffer.from(png,'base64')
  })
  await button('Remove image').waitFor()
  await p.getByRole('slider',{name:'Image scale'}).press('ArrowLeft')
  await p.getByRole('slider',{name:'Image rotation'}).press('ArrowRight')
  const json=await exportBuild()
  const {config}=JSON.parse(json.toString())
  assert.match(config.artwork,/^data:image\/(png|webp|jpeg);base64,.+/)
  assert.equal(config.artScale,.99)
  assert.equal(config.artRotation,1)
  await button('Remove image').click()
  await button('Remove image').waitFor({state:'hidden'})
  await button('My builds').click()
  await p.locator('dialog input[type=file]').setInputFiles({
    name:'rosette.json',mimeType:'application/json',buffer:json
  })
  await p.locator('dialog').waitFor({state:'hidden'})
  await button('Remove image').waitFor()
  const imported=JSON.parse((await exportBuild()).toString())
  assert.equal(imported.config.artwork,config.artwork)
  assert.equal(imported.config.artScale,config.artScale)
  assert.equal(imported.config.artRotation,config.artRotation)
  await button('Save build').click()
  await p.getByLabel('Build name').fill('Artwork test')
  await button('Save to my builds').click()
  await p.reload()
  await button('My builds').click()
  await p.locator('.load').filter({hasText:'Artwork test'}).click()
  await button('Remove image').waitFor()
  const restored=JSON.parse((await exportBuild()).toString())
  assert.equal(restored.config.artwork,config.artwork)
  assert.equal(restored.config.artScale,config.artScale)
  assert.equal(restored.config.artRotation,config.artRotation)
  await p.waitForTimeout(500)
  await p.screenshot({path:'test-results/artwork.png'})
  assert.deepEqual(errors,[])
  console.log('Dial artwork upload, scale, rotation, removal, reload and JSON round trip passed')
} finally {
  await browser.close()
}
