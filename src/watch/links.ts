import { BufferGeometry, Float32BufferAttribute } from 'three'
import type { Config } from '../config'
import { lugDrop, type Dims } from './shared'

// Total width reduction in mm from the lugs to the clasp.
export const strapTaper=(c:Config)=>c.taper ?? 4

interface Vertex {
  x:number, y:number, z:number, u:number, v:number, occlusion:number
}

class Surface {
  position:number[]=[]
  color:number[]=[]
  uv:number[]=[]
  index:number[]=[]

  point({x,y,z,u,v,occlusion}:Vertex) {
    this.position.push(x,y,z)
    this.color.push(occlusion,occlusion,occlusion)
    this.uv.push(u,v)
  }

  quad(a:number,b:number,c:number,d:number) {
    this.index.push(a,b,c,c,d,a)
  }

  build() {
    const geo = new BufferGeometry()
    geo.setAttribute('position',new Float32BufferAttribute(this.position,3))
    geo.setAttribute('color',new Float32BufferAttribute(this.color,3))
    geo.setAttribute('uv',new Float32BufferAttribute(this.uv,2))
    geo.setIndex(this.index)
    geo.computeVertexNormals()
    return geo
  }
}

// Barrel axis along X, bracelet travel along Y. A superellipse rounds the
// leading and trailing edges. The end bevel is independent of that curvature.
export function linkProfile(width:number, pitch:number, depth:number, barrel:boolean) {
  const s = new Surface()
  const steps=32
  const power=barrel ? 0.79 : 0.54
  const bevel=barrel ? 0.18 : 0.23
  const shape=(x:number)=>Math.sign(x)*Math.abs(x)**power
  const normals:number[]=[]
  const slope=(n:number)=>Math.sign(n)*Math.abs(n)**(2/power-1)
  const rings=[
    [-1,1.1,0.78],[-1,1,0.8],[-0.74,0.27,0.94],[0,0,1],
    [0,0,1],[0.74,0.27,0.94],[1,1,0.8],[1,1.1,0.78],
  ]
  rings.forEach(([axial,shrink,ao],k)=>{
    const x=(k<4 ? -1 : 1)*(width/2-bevel)+axial*bevel
    for(let j=0;j<steps;j++) {
      const a=j/steps*2*Math.PI
      const fy=shape(Math.cos(a)), fz=shape(Math.sin(a))
      const y=fy*(pitch/2-bevel*shrink)
      const z=fz*(depth/2-bevel*shrink)
      // Occlusion increases inside the wrist and between adjacent links.
      // The analytical profile normals keep softbox stripes level on the
      // wide center quads instead of bending along triangle diagonals.
      const inside=1-.82*Math.min(1,Math.max(0,-fz*1.55))
      const edge=1-(barrel ? .62 : .16)*Math.abs(axial)**2
      // The flat side of a link is open to light. A linear ramp toward the wrist
      // gives it form and stays smooth across the triangle fan that closes it.
      const occlusion=!barrel&&(k===0||k===7) ? .4+.5*z/depth
        : ao*inside*edge*(1-.89*Math.abs(fy)**5)
      const u=.5+.32*(k===0 || k===7 ? z/depth : x/width)
      s.point({x,y,z,u,v:.5+y/pitch,occlusion})
      const ny=slope(fy)/pitch,nz=slope(fz)/depth
      const inv=Math.sqrt(1-axial*axial)/Math.hypot(ny,nz)
      normals.push(axial,ny*inv,nz*inv)
      const i=k*steps+j,n=k*steps+(j+1)%steps
      if(k>0)s.quad(i-steps,n-steps,n,i)
    }
  })
  const end=(rings.length-1)*steps
  for(let j=1;j<steps-1;j++)s.index.push(0,j+1,j,end,end+j,end+j+1)
  const geo=s.build()
  geo.setAttribute('normal',new Float32BufferAttribute(normals,3))
  return geo
}

// Rice grain with its long axis on the bracelet travel. The exponent keeps the
// tips full, so staggered neighbours leave only small gaps above the pins.
export function riceBead(width:number,length:number,depth:number) {
  const s=new Surface()
  const rings=12,steps=16
  for(let k=0;k<=rings;k++) {
    const a=Math.PI*k/rings
    const y=-Math.cos(a)*length/2
    const radius=Math.max(0,Math.sin(a))**.55
    for(let j=0;j<steps;j++) {
      const b=j/steps*2*Math.PI
      const x=Math.cos(b)*radius*width/2,z=Math.sin(b)*radius*depth/2
      const occlusion=(.25+.75*radius)*(1-.75*Math.max(0,-Math.sin(b)))
      s.point({x,y,z,u:.5+.32*x/width,v:.5+y/length,occlusion})
      if(k===0)continue
      const i=k*steps+j,n=k*steps+(j+1)%steps
      s.quad(i-steps,i,n,n-steps)
    }
  }
  return s.build()
}

// Each lane of the solid end link follows the cylindrical case exactly on its
// inner edge, while its other edge steps to meet the first articulated row.
export function fittedEnd(d:Dims, x0:number,x1:number,stagger:number,raised:boolean) {
  const s=new Surface()
  const xSteps=14
  const columns=xSteps+1
  const ySteps=8
  const layer=columns*(ySteps+1)
  const edge=(n:number,total:number,maxInset:number)=>
    n===0 ? 0 : n===total ? 1 : maxInset+(1-2*maxInset)*(n-1)/(total-2)
  for(let side=0;side<2;side++) {
    for(let j=0;j<=ySteps;j++) {
      for(let i=0;i<=xSteps;i++) {
        const u=edge(i,xSteps,.043)
        const x=x0+(x1-x0)*u
        const from=Math.sqrt((d.r+.015)**2-x*x)
        const to=d.lugY+0.33-stagger
        const v=edge(j,ySteps,.05)
        const y=from+(to-from)*v
        const top=-.15-(y-d.r)*.21-.016*(y-d.r)**2+(raised ? .12 : 0)
        const edgeVertex=i===0||i===xSteps||j===0||j===ySteps
        const z=(side===0 ? top-(edgeVertex ? .14 : 0) : -4.64+(edgeVertex ? .14 : 0))-lugDrop(y,d.lugY)
        s.point({x,y,z,u,v,occlusion:(edgeVertex ? .38 : .98)*(side===1 ? .21 : 1)})
        const a=side*layer+j*columns+i
        if(i>0&&j>0) {
          if(!side)s.quad(a-columns-1,a-columns,a,a-1)
          else s.quad(a-columns-1,a-1,a,a-columns)
        }
      }
    }
  }
  const wall=(a:number,b:number)=>s.quad(a,a+layer,b+layer,b)
  for(let i=0;i<xSteps;i++) {
    wall(i,i+1)
    wall(layer-1-i,layer-2-i)
  }
  for(let j=0;j<ySteps;j++) {
    wall((j+1)*columns,j*columns)
    wall(j*columns+xSteps,(j+1)*columns+xSteps)
  }
  return s.build()
}
