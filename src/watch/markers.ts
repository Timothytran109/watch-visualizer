import * as T from 'three'
import type { Config } from '../config'
import type { Dims, Materials } from './shared'
import { Parts, extrusion, lume, rect, facetFrame } from './dialDetails'

const roman = ['XII','I','II','III','IIII','V','VI','VII','VIII','IX','X','XI']

// Rounded, geometric Arabic figures, drawn as strokes in a 1.2 x 2 mm grid.
// Quadratic curves give the bowls a continuous radius even in macro view.
function arabic(n:string) {
  const s = new T.Shape()
  const m = (x:number,y:number)=>s.moveTo(x,y)
  const l = (x:number,y:number)=>s.lineTo(x,y)
  const q = (x:number,y:number,a:number,b:number)=>s.quadraticCurveTo(x,y,a,b)
  function oval(x:number,y:number,w:number,h:number) {
    const hole = new T.Path()
    hole.absellipse(x,y,w,h,0,2*Math.PI,true,0)
    s.holes.push(hole)
  }
  switch (n) {
    case '0':
      s.absellipse(0,0,.625,1,0,2*Math.PI,false,0)
      oval(0,0,.34,.74)
      break
    case '1':
      m(-.45,.65); l(-.03,1); l(.18,1); l(.18,-.78); l(.48,-.78)
      l(.48,-1); l(-.48,-1); l(-.48,-.78); l(-.1,-.78); l(-.1,.61); l(-.34,.44)
      break
    case '2':
      m(-.58,.54); q(-.5,1.03,0,1.03); q(.6,1.03,.6,.44); q(.6,.12,.21,-.26)
      l(-.28,-.74); l(.61,-.74); l(.61,-1); l(-.61,-1); l(-.61,-.77)
      l(.04,-.07); q(.31,.21,.31,.44); q(.31,.78,.01,.78); q(-.23,.78,-.32,.46)
      break
    case '3':
      m(-.55,.77); l(-.55,1); l(.54,1); l(.54,.78); l(.07,.27)
      q(.63,.22,.63,-.36); q(.63,-1.02,-.05,-1.02); q(-.49,-1.02,-.63,-.64)
      l(-.40,-.52); q(-.26,-.78,-.04,-.78); q(.34,-.78,.34,-.36)
      q(.34,.04,-.2,.035); l(-.24,.23); l(.22,.77)
      break
    case '4': {
      m(.11,1); l(.40,1); l(.40,-.25); l(.65,-.25); l(.65,-.48); l(.40,-.48)
      l(.40,-1); l(.12,-1); l(.12,-.48); l(-.69,-.48); l(-.69,-.22)
      const hole = new T.Path()
      hole.moveTo(.12,.57); hole.lineTo(-.38,-.25); hole.lineTo(.12,-.25); hole.closePath()
      s.holes.push(hole)
      break
    }
    case '5':
      m(.54,1); l(.54,.74); l(-.24,.74); l(-.26,.24); q(.64,.41,.64,-.36)
      q(.64,-1.02,-.04,-1.02); q(-.48,-1.02,-.62,-.66); l(-.39,-.52)
      q(-.22,-.78,-.04,-.78); q(.36,-.78,.36,-.36); q(.36,.18,-.39,-.03)
      l(-.56,.09); l(-.51,1)
      break
    case '6': case '9':
      m(.41,1); l(-.08,.23); q(.61,.29,.61,-.39); q(.61,-1.02,0,-1.02)
      q(-.62,-1.02,-.62,-.38); q(-.62,-.11,-.45,.18); l(.06,1)
      oval(0,-.398,.334,.376)
      break
    case '7':
      m(-.59,1); l(.62,1); l(.62,.78); l(-.14,-1); l(-.47,-1); l(.29,.745); l(-.59,.745)
      break
    case '8':
      m(.34,.06); q(.65,-.06,.65,-.46); q(.65,-1.02,0,-1.02)
      q(-.65,-1.02,-.65,-.46); q(-.65,-.06,-.34,.06); q(-.57,.17,-.57,.51)
      q(-.57,1.03,0,1.03); q(.57,1.03,.57,.51); q(.57,.17,.34,.06)
      oval(0,.51,.30,.28); oval(0,-.44,.36,.335)
  }
  s.closePath()
  const g = extrusion(s,.195,.028)
  if (n === '9') g.rotateZ(Math.PI)
  return g
}

function romanGlyphs(index:number) {
  const list = [...roman[index]]
  const widths = list.map(ch=>ch==='I' ? 0.56 : 1.25)
  let offset = -widths.reduce((a,b)=>a+b,0)*0.5
  const pieces:T.BufferGeometry[] = []
  list.forEach((ch,i)=>{
    const x = offset+widths[i]/2
    offset+=widths[i]
    const line = (w:number,h:number,dx:number,dy:number,angle=0) => {
      pieces.push(extrusion(rect(w,h),.20,.016).rotateZ(angle).translate(x+dx,dy,0))
    }
    if (ch === 'I') {
      line(.18,2,0,0)
      for(const sign of [-1,1]) line(.42,.065,0,sign*1.031)
    } else {
      for(const sign of [-1,1]) {
        const tilt = ch==='X' ? .436 : .216
        line(sign===-1 ? .186:.105,ch==='X'?2.18:2.07,ch==='X'?0:sign*.225,0,-sign*tilt)
        line(.37,.06,sign*.45,1.04)
        if(ch==='X') line(.37,.06,sign*.45,-1.04)
      }
    }
  })
  return pieces
}

export function createMarkers(c:Config,d:Dims,m:Materials,root:T.Group) {
  const light = lume(c.indexPigment,c.indexGlow)
  const metal = m.metal(c.indexMetal)
  const parts = new Parts()
  const S = d.dialR/14.15
  for (let i=0;i<12;i++) {
    if (i===3 && c.movement !== 'NH38') continue
    if (i===9 && c.movement === 'NH38' && c.openHeart) continue
    const theta = i*Math.PI/6
    const x = Math.sin(theta), y = Math.cos(theta)
    const R = d.dialR*.779
    if(c.indices === 'Baton') {
      const w = i === 0 ? .71 : i%3===0 ? 1.02 : .849
      const h = 2.94*S
      const insetW = w-.315, insetH = h-.48
      for (const shift of i===0 ? [-.55,.55] : [0]) {
        const xx = R*x+shift
        const yy = R*y
        parts.add(extrusion(rect(w-.02,h-.02),.052,.048),m.metal(c.indexMetal,'dark'),xx,yy,.055,-theta)
        parts.add(facetFrame(w+.15,h+.15,insetW,insetH,.40),metal,xx,yy,.055,-theta)
        parts.add(extrusion(rect(insetW+.01,insetH+.01),.20,.012),light.material,xx,yy,.164,-theta)
        parts.add(new T.PlaneGeometry(2.9,h+2.9),light.spill,xx,yy,.457,-theta)
      }
    } else {
      const glyphR = d.dialR*.763
      if (c.indices === 'Arabic') {
        const number = (i||12).toString()
        ;[...number].forEach((digit,j)=>{
          const offset = (j-(number.length-1)*.5)*1.41
          parts.add(arabic(digit).scale(S,S,1),metal,x*glyphR+offset*S,y*glyphR,.039)
        })
      } else {
        const angle = -theta + (i>3 && i<9 ? Math.PI : 0)
        for (const piece of romanGlyphs(i)) parts.add(piece.scale(S,S,1),metal,x*glyphR,y*glyphR,.022,angle)
      }
      const dot = d.dialR*.899
      parts.add(new T.TorusGeometry(.31,.054,8,24),metal,dot*x,dot*y,.105)
      parts.add(new T.CylinderGeometry(.257,.257,.14,24).rotateX(Math.PI/2),light.material,dot*x,dot*y,.074)
      parts.add(new T.PlaneGeometry(2.6,2.6),light.spill,dot*x,dot*y,.17)
    }
  }
  parts.mount(root)
  return light.illuminate
}
