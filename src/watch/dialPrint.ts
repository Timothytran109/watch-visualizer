import { Color } from 'three'
import { getArtwork } from '../artwork'
import { hasDate, dialLabel, type Config } from '../config'

const tau = 2*Math.PI
const pixels = 2048
let lastPrint: { key:string, artwork:HTMLImageElement|undefined, canvas:HTMLCanvasElement }|undefined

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

// Cross-cut satin finish. Broken cuts of varying length prevent a tiled weave.
function linen(ctx:CanvasRenderingContext2D,r:number) {
  let seed=2019
  const random=()=> (seed=seed*16807%2147483647)/2147483647
  ctx.save()
  for(let axis=0;axis<2;axis++) {
    for(let i=0;i<1900;i++) {
      const x=r*(random()*2-1), y=r*(random()*2-1)
      const length=r*(.08+random()**2*1.8)
      const width=.009+random()**3*.055
      ctx.fillStyle='rgba(20,12,8,.17)'
      ctx.fillRect(x-length/2,y,length,width)
      ctx.fillStyle='rgba(255,251,233,.15)'
      ctx.fillRect(x-length/2,y+width,length,width*.65)
    }
    ctx.rotate(Math.PI/2)
  }
  ctx.restore()
}

function seeded(seed:number) {
  return () => (seed=seed*16807%2147483647)/2147483647
}

// The textures below overlay neutral light and shade, so the dial color tints them.
// Details span about two texels or more, and mipmaps filter them at distance.
function stardust(ctx:CanvasRenderingContext2D,r:number) {
  const random = seeded(4817)
  ctx.save()
  for(let i=0;i<9000;i++) {
    const a = random()*tau, d = r*Math.sqrt(random())
    const size = .014+random()**6*.036
    ctx.globalAlpha = .12+random()**3*.68
    ctx.fillStyle = random()<.72?'#fffaf0':'#08070c'
    ctx.beginPath()
    ctx.arc(d*Math.cos(a),d*Math.sin(a),size,0,tau)
    ctx.fill()
  }
  ctx.restore()
}

// Short crystal facets in random directions give an even, matte grain.
function frost(ctx:CanvasRenderingContext2D,r:number) {
  const random = seeded(7331)
  ctx.save()
  ctx.lineWidth = .03
  for(let i=0;i<16000;i++) {
    const a = random()*tau, d = r*Math.sqrt(random())
    const x = d*Math.cos(a), y = d*Math.sin(a)
    const turn = random()*tau, length = .06+random()**2*.3
    ctx.globalAlpha = .05+random()*.13
    ctx.strokeStyle = random()<.6?'#ffffff':'#0a0d12'
    ctx.beginPath()
    ctx.moveTo(x,y)
    ctx.lineTo(x+length*Math.cos(turn),y+length*Math.sin(turn))
    ctx.stroke()
  }
  ctx.restore()
}

// Soft mineral clouds crossed by a few wandering veins.
function stone(ctx:CanvasRenderingContext2D,r:number) {
  const random = seeded(9203)
  ctx.save()
  for(let i=0;i<150;i++) {
    const x = r*(random()*2-1), y = r*(random()*2-1)
    const size = r*(.05+random()**2*.24)
    const tone = random()<.5?'255,250,238':'10,8,12'
    const cloud = ctx.createRadialGradient(x,y,0,x,y,size)
    cloud.addColorStop(0,`rgba(${tone},${.06+random()*.1})`)
    cloud.addColorStop(1,`rgba(${tone},0)`)
    ctx.fillStyle = cloud
    ctx.fillRect(x-size,y-size,size*2,size*2)
  }
  ctx.lineJoin = 'round'
  for(let i=0;i<15;i++) {
    const start = random()*tau
    let x = r*Math.cos(start), y = r*Math.sin(start)
    let heading = start+Math.PI+(random()-.5)*1.5
    ctx.beginPath()
    ctx.moveTo(x,y)
    for(let j=0;j<70;j++) {
      heading += (random()-.5)*.7
      x += r*.03*Math.cos(heading)
      y += r*.03*Math.sin(heading)
      ctx.lineTo(x,y)
    }
    ctx.lineWidth = .09+random()*.12
    ctx.strokeStyle = 'rgba(10,8,12,.14)'
    ctx.stroke()
    ctx.lineWidth = .03+random()*.03
    ctx.strokeStyle = 'rgba(255,250,238,.34)'
    ctx.stroke()
  }
  ctx.restore()
}

// Interlocking metal lamellae follow three crystal directions.
function meteorite(ctx:CanvasRenderingContext2D,r:number) {
  const random = seeded(3571)
  for(let i=0;i<1500;i++) {
    ctx.save()
    ctx.rotate(Math.floor(random()*3)*Math.PI/3+.22+(random()-.5)*.03)
    const x = r*(random()*2-1), y = r*(random()*2-1)
    const length = r*(.1+random()**2*.75), width = .05+random()**2*.3
    ctx.globalAlpha = .07+random()*.15
    ctx.fillStyle = random()<.55?'#f7f8fa':'#0b0d12'
    ctx.fillRect(x-length/2,y,length,width)
    ctx.globalAlpha = .25
    ctx.fillStyle = '#0b0d12'
    ctx.fillRect(x-length/2,y+width,length,.022)
    ctx.restore()
  }
}

// Broad, curved growth layers. The shader adds the angle-dependent color.
function pearl(ctx:CanvasRenderingContext2D,r:number) {
  const random = seeded(6121)
  const tones = ['#ffffff','#f3c9dc','#bfe6e0','#2a2540']
  ctx.save()
  ctx.lineCap = 'round'
  for(let i=0;i<420;i++) {
    const x = r*(random()*2.4-1.2), y = r*(random()*2.4-1.2)
    const length = r*(.2+random()*.7), bend = r*(random()-.5)*.5
    ctx.globalAlpha = .025+random()*.065
    ctx.lineWidth = r*(.004+random()**2*.07)
    ctx.strokeStyle = tones[Math.floor(random()*tones.length)]
    ctx.beginPath()
    ctx.moveTo(x-length/2,y-length*.2)
    ctx.quadraticCurveTo(x+bend,y+bend,x+length/2,y+length*.25)
    ctx.stroke()
  }
  ctx.restore()
}

// Fired glass is lighter at the center and pools darker near the edge.
function enamel(ctx:CanvasRenderingContext2D,r:number) {
  const pool = ctx.createRadialGradient(0,0,0,0,0,r)
  pool.addColorStop(0,'rgba(255,253,245,.12)')
  pool.addColorStop(.6,'rgba(255,253,245,.03)')
  pool.addColorStop(1,'rgba(12,8,16,.2)')
  ctx.fillStyle = pool
  ctx.fillRect(-r,-r,2*r,2*r)
}

// Dense copper and silver flakes over a deep glass ground.
function aventurine(ctx:CanvasRenderingContext2D,r:number) {
  const random = seeded(8513)
  ctx.save()
  ctx.fillStyle = 'rgba(4,5,14,.3)'
  ctx.fillRect(-r,-r,2*r,2*r)
  for(let i=0;i<15000;i++) {
    const a = random()*tau, d = r*Math.sqrt(random())
    const size = .028+random()**5*.07
    ctx.globalAlpha = .15+random()**2*.75
    ctx.fillStyle = random()<.6?'#e8ae72':'#e6f0ff'
    ctx.fillRect(d*Math.cos(a),d*Math.sin(a),size,size)
  }
  ctx.restore()
}

// Diagonal bridge stripes for the skeleton plate.
function stripes(ctx:CanvasRenderingContext2D,r:number) {
  const step = r/8
  ctx.save()
  ctx.rotate(.5)
  for(let i=-12;i<12;i++) {
    const x = i*step
    const shade = ctx.createLinearGradient(x,0,x+step,0)
    shade.addColorStop(0,'rgba(255,255,255,.22)')
    shade.addColorStop(1,'rgba(8,8,12,.18)')
    ctx.fillStyle = shade
    ctx.fillRect(x,-1.5*r,step,3*r)
  }
  ctx.restore()
}

// A smooth minute-track surround frames the engine-turned central field.
function chapterBorder(ctx:CanvasRenderingContext2D,r:number) {
  for(const [radius,stroke] of [[.883,'#140d0955'],[.887,'#fffbe8aa'],[.895,'#140d0966']] as const) {
    ctx.beginPath()
    ctx.arc(0,0,r*radius,0,tau)
    ctx.lineWidth=.035
    ctx.strokeStyle=stroke
    ctx.stroke()
  }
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
  const artwork = c.artwork ? getArtwork(c.artwork) : undefined
  const secondary = dialLabel(c)
  const key = JSON.stringify([c.artScale,c.artRotation,c.dial,c.finish,c.branding,c.brand,secondary,c.ink,c.indices,c.movement,c.openHeart,r])
  if(lastPrint?.key === key && lastPrint.artwork === artwork) return lastPrint.canvas
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = pixels
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = c.dial
  ctx.fillRect(0,0,pixels,pixels)
  ctx.translate(pixels/2,pixels/2)
  ctx.scale(pixels/(r*2),pixels/(r*2))
  if (c.finish === 'Sunburst') brush(ctx,r)
  if (c.finish === 'Linen') linen(ctx,r)
  if (c.finish === 'Stardust') stardust(ctx,r)
  if (c.finish === 'Frost') frost(ctx,r)
  if (c.finish === 'Stone') stone(ctx,r)
  if (c.finish === 'Meteorite') meteorite(ctx,r)
  if (c.finish === 'Mother of pearl') pearl(ctx,r)
  if (c.finish === 'Enamel') enamel(ctx,r)
  if (c.finish === 'Aventurine') aventurine(ctx,r)
  if (c.finish === 'Skeleton') stripes(ctx,r)
  if (c.finish === 'Guilloché' || c.finish === 'Waffle') chapterBorder(ctx,r)
  if (artwork && artwork.naturalWidth && artwork.naturalHeight) {
    const scale = 2*r*(c.artScale ?? 1)/Math.max(artwork.naturalWidth,artwork.naturalHeight)
    const width = artwork.naturalWidth*scale, height = artwork.naturalHeight*scale
    ctx.save()
    ctx.rotate((c.artRotation ?? 0)*tau/360)
    ctx.drawImage(artwork,-width/2,-height/2,width,height)
    ctx.restore()
  }
  const base = new Color(c.dial)
  const dark = base.r*.22+base.g*.71+base.b*.07 < .16
  const ticks = dark ? '#f6f1dd' : '#30271c'
  ctx.save()
  ctx.scale(r/14.15,r/14.15)
  // Contact shade stays local to each applied marker, below the metal.
  if (c.indices === 'Baton') {
    for (let i=0;i<12;i++) {
      if (i===3 && hasDate(c)) continue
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
  if(c.movement==='NH34'){
    ctx.save()
    ctx.font = '600 .84px Arial, sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    for(let hour=1;hour<=24;hour++){
      const angle = hour*tau/24
      // Leave clearance for the lens at three and the emblem at twelve.
      const radius = hour===6 ? 8 : hour===24 ? 8.85 : 8.55
      ctx.fillText(hour%2?'·':String(hour),radius*Math.sin(angle),-radius*Math.cos(angle))
    }
    ctx.restore()
  }
  if (c.branding) {
    ctx.fillStyle = c.ink
    // Lettering sits above and below the hand stack within the clear zone.
    caption(ctx,c.brand,-4.70,1.33,8.95,.153,'600 $px Georgia, "Times New Roman", serif')
    caption(ctx,secondary,5.30,.825,8.3,.155,'600 $px Arial, sans-serif')
    if(secondary) {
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
  lastPrint = {key,artwork,canvas}
  return canvas
}
