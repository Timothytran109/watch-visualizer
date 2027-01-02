// Deterministic NH38 audit capture. A virtual clock fixes the balance and rotor phase in every still.
// Usage with the dev server running: node tests/nh38-audit.mjs <size> <output folder> open closed
// Set DETAIL=1 to add Macro and Back close-ups. Set SOFTWARE=1 on machines without a GPU.
// Set SCENES=1 to add lighting and mobile stills after the other captures. They always use the open dial,
// so the script switches it open even when only closed was requested.
import { mkdirSync, writeFileSync } from 'node:fs'
import { chromium } from 'playwright'
import { expect } from 'playwright/test'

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
  // __drawn counts canvas draws since the last clear, so a blank frame can fail the capture.
  window.__skip=false
  window.__drawn=0
  const P=WebGL2RenderingContext.prototype
  const bind=P.bindFramebuffer
  P.bindFramebuffer=function(t,f){if(t!==this.READ_FRAMEBUFFER)this.__fb=f;return bind.call(this,t,f)}
  const clear=P.clear
  P.clear=function(bits){if(!this.__fb&&bits&this.COLOR_BUFFER_BIT)window.__drawn=0;return clear.call(this,bits)}
  for(const k of ['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced']){
    const o=P[k];P[k]=function(...a){if(window.__skip&&!this.__fb)return;if(!this.__fb)window.__drawn++;return o.apply(this,a)}
  }
  let now=0,id=0,queue=new Map()
  performance.now=()=>now
  const real=window.requestAnimationFrame.bind(window)
  window.requestAnimationFrame=f=>{queue.set(++id,f);return id}
  window.cancelAnimationFrame=i=>queue.delete(i)
  window.__advance=(n,skip)=>new Promise((res,rej)=>{
    const step=()=>{
      try{ if(!n--)return res(); now+=1000/12; window.__skip=skip&&n>0; const q=[...queue.values()]; queue.clear(); q.forEach(f=>f(now)); real(step)}
      catch(e){rej(e)}
    }
    real(step)
  })
})
const click=n=>page.getByRole('button',{name:n,exact:true}).click()
// A closed dial stops redrawing once the pose settles, so only the open dial can skip draws.
let skip=false
const advance=n=>page.evaluate(([n,skip])=>window.__advance(n,skip),[n,skip])
const section=async n=>{const h=page.locator('.sectionHead').filter({hasText:n});if(await h.getAttribute('aria-expanded')!=='true')await h.click()}
const view=async n=>{await click('Camera views');await page.locator('.camera button').filter({hasText:n}).click()}
const canvas=page.locator('canvas')
// Each sample resets the count, so an old frame cannot hide a renderer that stopped drawing.
const sample=async(n,frames=24)=>{
  await page.evaluate(()=>{window.__drawn=0})
  await advance(frames)
  if(!await page.evaluate(()=>window.__drawn))throw new Error(`${n} has no watch in the final frame`)
  return page.screenshot()
}
const save=(n,png)=>writeFileSync(`${out}/${n}.png`,png)
const shot=async n=>save(n,await sample(n))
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
    skip=st==='open'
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
  if(process.env.SCENES==='1'){
    const sw=page.getByRole('switch',{name:'Open heart'})
    if(await sw.getAttribute('aria-checked')!=='true')await sw.click()
    skip=true
    // CSS transitions use real time, not the virtual clock, so turn them off.
    await page.addStyleTag({content:'*,*::before,*::after{transition:none!important;animation:none!important}'})
    const light=async label=>{
      await click('Lighting')
      await page.getByLabel('Environment',{exact:true}).selectOption({label})
      await click('Lighting')
    }
    // Light and camera easing still change edge pixels for about 48 frames, so settle for 72.
    // The balance repeats every 4 frames, so a settled scene gives the same image 24 frames later.
    const scene=async n=>{
      const before=await sample(n,72),after=await sample(n)
      if(!before.equals(after))throw new Error(`${n} has not settled`)
      save(n,after)
    }
    await light('Studio');await view('Perspective');await scene(`${size}-open-Studio-Perspective`)
    for(const env of ['Daylight','Dark studio','Darkness']){
      await light(env)
      for(const v of ['Front','Macro']){await view(v);await scene(`${size}-open-${env.replace(' ','-')}-${v}`)}
    }
    await light('Studio');await view('Front')
    const width=await canvas.evaluate(c=>c.width)
    await page.setViewportSize({width:390,height:844})
    // A resize blanks the canvas without a clear call. Wait for it, so the next sample counts only new draws.
    await expect.poll(()=>canvas.evaluate(c=>c.width)).not.toBe(width)
    await scene(`${size}-open-mobile-Front`)
  }
}catch(e){
  process.exitCode=1;console.error(e.message)
  // Best effort: a failed screenshot must not hide the error above.
  await page.screenshot({path:out+'/fail.png',timeout:5000}).catch(()=>{})
}finally{
  console.log(size,states.join(),'ms',Date.now()-t0,'errors',errors)
  if(errors.length)process.exitCode=1
  await browser.close()
}
