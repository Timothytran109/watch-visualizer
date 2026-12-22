import { Color } from 'three'
import type { Config } from '../config'

const tau = 2*Math.PI
const pixels = 2048
let lastPrint: { key:string, canvas:HTMLCanvasElement }|undefined

function brush(ctx:CanvasRenderingContext2D,r:number) {
  // Deterministic striations in texture space, filtered by mipmapping.
  let seed = 6274
  const random = () => {
    seed = (seed*16807)%2147483647
    return seed/2147483647
  }
  for (let i=0;i<4500;i++) {
    const a = random()*tau
    const x = Math.cos(a), y = Math.sin(a)
    const start = r*random()*.66
    ctx.globalAlpha = .017+random()*.059
    ctx.lineWidth = random()*.019+.005
    ctx.strokeStyle = random()<.49?'#f7efe3':'#08060a'
    ctx.beginPath()
    ctx.moveTo(start*x,start*y)
    ctx.lineTo(r*x,r*y)
    ctx.stroke()
  }
  ctx.globalAlpha = 1
}

function caption(ctx:CanvasRenderingContext2D,text:string,y:number,size:number,width:number,kern:number,font:string) {
  if (!text) return
  const chars = [...text]
  const units = 100
  ctx.save()
  ctx.translate(0,y)
  ctx.scale(1/units,1/units)
  ctx.font = font.replace('$',String(Math.round(size*units)))
  ctx.textBaseline = 'alphabetic'
  const widths = chars.map(ch=>ctx.measureText(ch).width)
  const full = widths.reduce((a,b)=>a+b,0)+kern*(chars.length-1)*units
  ctx.scale(Math.min(1,width*units/full),1)
  let x = -full/2
  chars.forEach((ch,i)=>{
    ctx.fillText(ch,x,0)
    x += widths[i] + kern*units
  })
  ctx.restore()
}

export function dialPrint(c:Config,r:number) {
  const key = JSON.stringify([c.dial,c.finish,c.branding,c.brand,c.secondary,c.ink,c.indices,c.movement,c.openHeart,r])
  if(lastPrint?.key === key) return lastPrint.canvas
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = pixels
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = c.dial
  ctx.fillRect(0,0,pixels,pixels)
  ctx.translate(pixels/2,pixels/2)
  ctx.scale(pixels/(r*2),pixels/(r*2))
  if (c.finish === 'Sunburst') brush(ctx,r)
  const base = new Color(c.dial)
  const dark = base.r*.22+base.g*.71+base.b*.07 < .16
  const ticks = dark ? '#f6f1dd' : '#30271c'
  ctx.save()
  ctx.scale(r/14.15,r/14.15)
  // Contact shade stays local to each applied marker, below the metal.
  if (c.indices === 'Baton') {
    for (let i=0;i<12;i++) {
      if (i===3 && c.movement !== 'NH38') continue
      if (i===9 && c.movement==='NH38' && c.openHeart) continue
      ctx.save()
      ctx.rotate(i*tau/12)
      for (const shift of i===0 ? [-.55,.55] : [0]) {
        for (let j=0;j<9;j++) {
          const pad = j*.035
          ctx.fillStyle = 'rgba(16,9,0,0.044)'
          ctx.fillRect(-.46-pad+shift,-12.50-pad,.96+2*pad,3.08+2*pad)
        }
      }
      ctx.restore()
    }
  }
  ctx.strokeStyle = ticks
  ctx.globalAlpha = .48
  ctx.lineWidth = .028
  ctx.beginPath()
  ctx.arc(0,0,13.78,0,tau)
  ctx.stroke()
  ctx.fillStyle = ticks
  for(let i=0;i<240;i++) {
    const major = i%20===0
    const minute = i%4===0
    const width = major?.165:minute?.082:.037
    ctx.globalAlpha = major?.99:minute?.90:.55
    ctx.fillRect(-width/2,-13.78,width,major?(c.indices==='Baton'?.86:.58):minute?.54:.2)
    ctx.rotate(tau/240)
  }
  ctx.globalAlpha = 1
  if (c.branding) {
    ctx.fillStyle = c.ink
    // Lettering sits above and below the hand stack within the clear zone.
    caption(ctx,c.brand,-4.70,1.33,8.95,.153,'600 $px Georgia, "Times New Roman", serif')
    caption(ctx,c.secondary,5.30,.825,8.3,.155,'600 $px Arial, sans-serif')
    if(c.secondary) {
      ctx.strokeStyle = c.ink
      ctx.globalAlpha = .75
      ctx.lineWidth = .041
      ctx.beginPath()
      ctx.moveTo(-1.72,5.94); ctx.lineTo(-.32,5.94)
      ctx.moveTo(.32,5.94); ctx.lineTo(1.72,5.94)
      ctx.stroke()
      ctx.beginPath()
      ctx.moveTo(-.15,5.94); ctx.lineTo(0,5.81); ctx.lineTo(.15,5.94); ctx.lineTo(0,6.07)
      ctx.closePath()
      ctx.fill()
    }
  }
  ctx.restore()
  lastPrint = {key,canvas}
  return canvas
}
