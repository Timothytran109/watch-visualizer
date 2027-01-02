// Regenerates the icons and the link preview image in public/ from a running dev server.
// Usage: node scripts/preview-image.mjs http://127.0.0.1:5173/
import { chromium } from 'playwright'
import { readFile, writeFile } from 'node:fs/promises'

const url=process.argv[2]
if(!url)throw new Error('Give the dev server URL, for example http://127.0.0.1:5173/')
const file=name=>new URL('../public/'+name,import.meta.url)
const mark=await readFile(file('vellune.svg'),'utf8')
const limit=200*1024

const browser=await chromium.launch({
  channel:process.env.PW_CHANNEL||'msedge',headless:true,
  args:['--use-angle=metal','--enable-webgl','--enable-gpu']
})
try{
  const icon=await browser.newPage()
  for(const size of [180,192,512]){
    await icon.setViewportSize({width:size,height:size})
    await icon.setContent(`<style>body{margin:0;height:100vh;display:grid;place-items:center;background:#f9f9f7}svg{width:60vw;margin-top:4vh}</style>${mark}`)
    await writeFile(file(`icon-${size}.png`),await icon.screenshot())
  }

  const p=await browser.newPage({viewport:{width:1200,height:630},deviceScaleFactor:2})
  p.setDefaultTimeout(30000)
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  const button=name=>p.getByRole('button',{name,exact:true})
  await p.goto(url)
  await button('Choose preset').click()
  await p.getByRole('button',{name:/^Emerald Open Heart/}).click()
  await button('Display time').click()
  await button('Photography · 10:10').click()
  await button('Lighting').click()
  await p.getByLabel('Quality').getByRole('button',{name:'Ultra'}).click()
  await button('Close lighting').click()
  await p.addStyleTag({content:`
    header,aside,.titleBlock,.stageTools,.dock,.popover,.notice{display:none!important}
    .stage:after{inset:auto 4% 4% 50%}
    canvas{left:44%;width:56%;--frame-bottom:0}
    .card{position:absolute;left:76px;top:50%;transform:translateY(-52%);color:#232422}
    .card svg{width:74px;display:block}
    .card b{display:block;font:600 78px/1 var(--serif);letter-spacing:9px;margin:26px 0 20px}
    .card p{font-size:27px;font-weight:550;margin:0;color:#55564f}`})
  await p.evaluate(mark=>{
    const card=document.createElement('div')
    card.className='card'
    card.innerHTML=mark+'<b>VELLUNE</b><p>Design your own watch in 3D</p>'
    document.querySelector('.stage').append(card)
  },mark)
  await p.evaluate(()=>document.fonts.ready)
  await p.waitForLoadState('networkidle')
  await p.waitForTimeout(4000)
  if(errors.length)throw new Error('The page reported errors: '+errors.join('; '))
  let image
  for(let quality=92;quality>=50&&!(image?.length<limit);quality-=4)
    image=await p.screenshot({type:'jpeg',quality,scale:'css'})
  if(image.length>=limit)throw new Error('The preview image is over 200 KB')
  await writeFile(file('preview.jpg'),image)
  console.log(`Wrote 3 icons and preview.jpg (${Math.round(image.length/1024)} KB)`)
}finally{
  await browser.close()
}
