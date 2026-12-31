import * as T from 'three'
import type { Config } from '../config'
import type { Dims, Materials } from './shared'
import { knurl, printRing, ring, tau, turn } from './caseHelpers'

/** Ceramic is glossy, aluminum is satin anodized metal, sapphire has a clear polished surface. */
function insertFinish(material:Config['insertMaterial'],color:string) {
  if(material==='Sapphire') return new T.MeshPhysicalMaterial({
    color,metalness:.05,roughness:.16,clearcoat:1,clearcoatRoughness:.03
  })
  if(material==='Aluminum') return new T.MeshStandardMaterial({color,metalness:.72,roughness:.46})
  return new T.MeshStandardMaterial({color,metalness:.32,roughness:.29})
}

/** Pick the ink with the higher contrast from the linear luminance of the insert. */
function insertInk(color:string) {
  const {r,g,b} = new T.Color(color)
  return r*.2126+g*.7152+b*.0722 < .18 ? '#fff7df' : '#12141a'
}

function drawScale(ctx:CanvasRenderingContext2D,middle:number,scale:Config['insertScale'],ink:string) {
  const gmt = scale==='GMT', countdown = scale==='Countdown'
  const count = gmt ? 24 : 60
  ctx.fillStyle = ink
  ctx.font = 'bold 1.46px Arial'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  for(let j=0; j<count; j++) {
    if(j===0) {
      ctx.beginPath()
      ctx.moveTo(-.93,-middle-.78);ctx.lineTo(.93,-middle-.78);ctx.lineTo(0,-middle+.98);ctx.fill()
    } else if(j%(gmt ? 2 : 10)===0) ctx.fillText(String(countdown ? count-j : j),0,-middle+.05)
    else if(gmt) ctx.fillRect(-.13,-middle-.45,.26,.9)
    else if(j%5===0) ctx.fillRect(-.16,-middle-.7,.32,1.4)
    else if(countdown ? j>45 : j<15) ctx.fillRect(-.05,-middle-.8,.1,.7)
    ctx.rotate(tau/count)
  }
}

export function createBezel(c:Config,d:Dims,m:Materials) {
  const group = new T.Group()
  const r = d.r - .15, a = d.crystalR
  const polished = m.metal(c.bezelMetal)
  const black = new T.MeshStandardMaterial({color:0x12141a,metalness:.32,roughness:.29})
  turn(group, polished, [
    [a+.05,1.04],[r-.14,1.04],[r,1.19],[r,1.42],[r-.07,1.5],
    [a+.33,1.5],[a+.33,2.78],[a+.21,2.91],[a+.05,2.91],[a+.05,1.04]
  ])
  ring(group,black,a+.043,.075,2.755)
  if(c.bezel === 'Fluted') {
    // Wider and deeper cuts at the rim, disappearing in the inner polished lip.
    knurl(group,polished,96,[
      [r-.28,1.46,.20,0],[r-.2,1.55,.21,.05],[r-.23,1.62,.19,.18],
      [a+.45,2.78,0,.09],[a+.31,2.83,0,.05]
    ],.051)
  } else if(c.bezel === 'Smooth') {
    turn(group,polished,[
      [r-.08,1.48],[r-.035,1.55],[r-.055,1.73],[r-.16,1.94],
      [r-.34,2.16],[r-.65,2.39],[r-1.04,2.59],[a+.95,2.8],
      [a+.51,2.87],[a+.29,2.87],[a+.24,2.74]
    ])
  } else {
    knurl(group,polished,112,[
      [r-.1,1.46,.17,0],[r-.07,1.61,.31,0],[r-.07,2.46,.31,0],
      [r-.11,2.64,.16,0],[r-.24,2.78,0,0],[r-.41,2.78,0,0]
    ])
    const primary = c.insertColor ?? '#12141a', second = c.insertSecond
    const insert = (color:string) => turn(group,insertFinish(c.insertMaterial,color),[
      [a+.31,1.6],[r-.31,1.6],[r-.31,2.78],[a+.31,2.78],[a+.31,1.6]
    ])
    // The first half of the lathe sweep covers +X. Turn it to twelve or six.
    const half = (color:string,angle:number) => {
      const mesh = insert(color)
      mesh.geometry.setDrawRange(0,mesh.geometry.index!.count/2)
      mesh.rotation.z = angle
    }
    if(second) {
      half(primary,Math.PI/2)
      half(second,-Math.PI/2)
    } else insert(primary)
    const middle = (r+a)/2
    printRing(group,r-.28,a+.29,2.789,ctx=>{
      if(!second) {
        drawScale(ctx,middle,c.insertScale,insertInk(primary))
        return
      }
      // Clip each pass so numerals on the split contrast with both colors.
      for(const [top,color] of [[-r,primary],[0,second]] as const) {
        ctx.save()
        ctx.beginPath()
        ctx.rect(-r,top,r*2,r)
        ctx.clip()
        drawScale(ctx,middle,c.insertScale,insertInk(color))
        ctx.restore()
      }
    })
  }
  return group
}
