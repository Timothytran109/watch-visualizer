// Deterministic NH38 audit capture. A virtual clock fixes the balance and rotor phase in every still.
// Usage with the dev server running: node tests/nh38-audit.mjs <size> <output folder> open closed
// Set DETAIL=1 to add Macro and Back close-ups. Set SOFTWARE=1 on machines without a GPU.
import { mkdirSync } from 'node:fs'
import { chromium } from 'playwright'

const [size='40',out='test-results/nh38-audit',...picked]=process.argv.slice(2)
const states=picked.length?picked:['open','closed']
mkdirSync(out,{recursive:true})
const browser=await chromium.launch({
  channel:process.env.PW_CHANNEL||'msedge',
  args:process.env.SOFTWARE?['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']
    :process.platform==='darwin'?['--use-angle=metal','--enable-webgl','--enable-gpu']:[]
})
const page=await browser.newPage({viewport:{width:1440,height:940}})
page.setDefaultTimeout(30000)
const errors=[]
page.on('pageerror',e=>errors.push(e.message))
page.on('console',m=>{if(['warning','error'].includes(m.type()))errors.push(m.text())})
await page.addInitScript(()=>{
  // While settling, skip draws aimed at the canvas. Offscreen passes (shadows, PMREM) still run.
  window.__skip=false
  const P=WebGL2RenderingContext.prototype
  const bind=P.bindFramebuffer
  P.bindFramebuffer=function(t,f){if(t!==this.READ_FRAMEBUFFER)this.__fb=f;return bind.call(this,t,f)}
  for(const k of ['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced']){
    const o=P[k];P[k]=function(...a){if(!window.__skip||this.__fb)return o.apply(this,a)}
  }
  let now=0,id=0,queue=new Map()
  performance.now=()=>now
  const real=window.requestAnimationFrame.bind(window)
  window.requestAnimationFrame=f=>{queue.set(++id,f);return id}
  window.cancelAnimationFrame=i=>queue.delete(i)
  window.__advance=n=>new Promise(res=>{
    const step=()=>{ if(!n--)return res(); now+=1000/12; window.__skip=n>0; const q=[...queue.values()]; queue.clear(); q.forEach(f=>f(now)); real(step)}
    real(step)
  })
})
const click=n=>page.getByRole('button',{name:n,exact:true}).click()
const advance=n=>page.evaluate(n=>window.__advance(n),n)
const section=async n=>{const h=page.locator('.sectionHead').filter({hasText:n});if(await h.getAttribute('aria-expanded')!=='true')await h.click()}
const view=async n=>{await click('Camera views');await page.locator('.camera button').filter({hasText:n}).click()}
const canvas=page.locator('canvas')
const shot=async n=>{await advance(24);await page.screenshot({path:`${out}/${n}.png`})}
const t0=Date.now()
try{
  await page.goto(process.env.URL||'http://127.0.0.1:5173/')
  await canvas.waitFor(); await page.evaluate(()=>document.fonts.ready)
  await click('Display time');await click('Photography · 10:10')
  await click('Choose preset');await page.locator('.presets button').filter({hasText:'Emerald Open Heart'}).click()
  await section('Case & bezel')
  await page.getByRole('button',{name:new RegExp('^'+size+'( ?mm)?$')}).first().click()
  await section('Movement')
  for(const st of states){
    const sw=page.getByRole('switch',{name:'Open heart'})
    if((await sw.getAttribute('aria-checked')==='true')!==(st==='open'))await sw.click()
    for(const v of ['Front','Macro','Side','Back','Bracelet']){await view(v);await shot(`${size}-${st}-${v}`)}
    if(process.env.DETAIL){
      await click('Hide customization')
      for(const v of ['Macro','Back']){
        await view(v)
        const b=await canvas.boundingBox();await page.mouse.move(b.x+b.width/2,b.y+b.height/2)
        await page.mouse.wheel(0,-560)
        await shot(`${size}-${st}-${v}-zoom`)
      }
      await click('Show customization')
    }
  }
}catch(e){process.exitCode=1;console.error(e.message);await page.screenshot({path:out+'/fail.png'})}
console.log(size,states.join(),'ms',Date.now()-t0,'errors',errors)
if(errors.length)process.exitCode=1
await browser.close()
