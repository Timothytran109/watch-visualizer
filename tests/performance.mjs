import { chromium } from 'playwright'

// Measure requestAnimationFrame delivery with a moving camera, including any
// dropped callbacks. This measures browser frame pacing, not GPU timings.
const browser=await chromium.launch({
  channel:process.env.PW_CHANNEL||'chrome',
  args:process.platform==='darwin'?['--use-angle=metal','--enable-webgl','--enable-gpu']:[]
})
try {
  const page=await browser.newPage({viewport:{width:1280,height:800}})
  await page.goto(process.env.URL||'http://127.0.0.1:5173/')
  await page.getByRole('button',{name:'Auto rotate'}).click()
  const metrics=await page.evaluate(async()=>{
    const canvas=document.querySelector('canvas')
    const gl=canvas.getContext('webgl2')
    const debug=gl.getExtension('WEBGL_debug_renderer_info')
    const intervals=[]
    let last=performance.now()
    for(let i=0;i<120;i++){
      const now=await new Promise(requestAnimationFrame)
      if(i>=20)intervals.push(now-last)
      last=now
    }
    return {
      buffer:[canvas.width,canvas.height],
      frames:intervals.length,
      fps:1000*intervals.length/intervals.reduce((sum,dt)=>sum+dt),
      p95ms:intervals.sort((a,b)=>a-b)[94],
      renderer:debug?gl.getParameter(debug.UNMASKED_RENDERER_WEBGL):'unknown'
    }
  })
  console.log(metrics)
} finally {
  await browser.close()
}
