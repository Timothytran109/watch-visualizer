import {
  BufferGeometry, Color, CylinderGeometry, DataTexture, Float32BufferAttribute, Group,
  InstancedMesh, LinearFilter, LinearMipMapLinearFilter, Matrix4, Mesh, MeshStandardMaterial,
  RepeatWrapping, SphereGeometry, Vector3, type CurvePath
} from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import type { Config } from '../config'
import type { Dims, Materials } from './shared'
import { strapTaper } from './links'

// Repeatable pebbled hide. Distance to the nearest two cells describes the
// narrow valleys in the grain. Interpolate the tiny peaks at grazing angles.
function hideTexture() {
  const n=256,cells=36
  const pixels=new Uint8Array(4*n*n)
  const seed=(x:number,y:number)=>{
    const noise=Math.sin(((x+cells)%cells)*25.21+((y+cells)%cells)*91.77)*24652.376
    return noise-Math.floor(noise)
  }
  const locations=Array.from({length:cells*cells},(_,k)=>{
    const x=k%cells,y=Math.floor(k/cells)
    return [.08+seed(x,y)*.84,.08+seed(y+19,x+8)*.84]
  })
  for(let j=0;j<n;j++)for(let i=0;i<n;i++) {
    const x=cells*i/n+.068*Math.sin(j*.39),y=cells*j/n+.07*Math.sin(i*.49)
    let first=10,second=10
    for(let row=Math.floor(y)-1;row<=Math.floor(y)+1;row++) {
      for(let col=Math.floor(x)-1;col<=Math.floor(x)+1;col++) {
        const p=locations[(col+cells)%cells+(row+cells)%cells*cells]
        const dist=(p[0]+col-x)**2+(p[1]+row-y)**2
        if(dist<first) {second=first;first=dist}
        else if(dist<second) second=dist
      }
    }
    const v=Math.min(250,112+95*Math.min(1,(Math.sqrt(second)-Math.sqrt(first))*4.8)+38*seed(i,j))
    pixels.set([v,v,v,255],(j*n+i)*4)
  }
  return repeating(pixels,n)
}

function repeating(pixels:ConstructorParameters<typeof DataTexture>[0],n:number) {
  const tex=new DataTexture(pixels,n,n)
  tex.wrapS=tex.wrapT=RepeatWrapping
  tex.magFilter=LinearFilter
  tex.minFilter=LinearMipMapLinearFilter
  tex.generateMipmaps=true
  tex.anisotropy=4
  tex.needsUpdate=true
  return tex
}

function strapWidth(c:Config,d:Dims) {
  const taper=strapTaper(c)
  return (t:number)=>d.lugWidth-.18-taper*(1-(1-Math.min(1,t*1.3))**2)
}

// Sweep a closed section of [width fraction, height in mm, occlusion] points.
function sweep(section:number[][],path:CurvePath<Vector3>,width:(t:number)=>number) {
  const pos:number[]=[],uv:number[]=[],col:number[]=[],indices:number[]=[]
  const steps=84,segments=section.length
  const length=path.getLength()
  for(let i=0;i<=steps;i++) {
    const t=i/steps,w=width(t)
    const p=path.getPoint(t),tan=path.getTangent(t)
    for(let j=0;j<segments;j++) {
      const [x,z,ao]=section[j]
      pos.push(x*w,p.y-tan.z*z,p.z+tan.y*z)
      col.push(ao,ao,ao)
      uv.push(x*w/14+.5,length*t/12)
      if(i===steps)continue
      const a=i*segments+j,b=i*segments+(j+1)%segments
      indices.push(a,b,b+segments,a,b+segments,a+segments)
    }
  }
  const geo=new BufferGeometry()
  geo.setAttribute('position',new Float32BufferAttribute(pos,3))
  geo.setAttribute('uv',new Float32BufferAttribute(uv,2))
  geo.setAttribute('color',new Float32BufferAttribute(col,3))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  return geo
}

// Nylon is a plain weave. Mesh is a chevron of slanted wire loops.
function wovenTexture(wire:boolean) {
  const n=256,cells=wire ? 20 : 32
  const pixels=new Uint8Array(4*n*n)
  const arch=(v:number)=>Math.sin(Math.PI*v)
  for(let j=0;j<n;j++)for(let i=0;i<n;i++) {
    const x=cells*i/n,y=cells*j/n
    const col=Math.floor(x),row=Math.floor(y),u=x-col,v=y-row
    const height=wire
      ? Math.sqrt(arch(u))*(.3+.7*Math.abs(arch(y+(col%2 ? u : 1-u))))
      : (col+row)%2 ? arch(u)*(.6+.4*arch(v)) : arch(v)*(.6+.4*arch(u))
    const value=95+155*height
    pixels.set([value,value,value,255],(j*n+i)*4)
  }
  return repeating(pixels,n)
}

const rubberSection=[
  [-.5,-.65,.4],[-.5,.45,.8],[-.48,.72,.92],[-.44,.86,1],[-.25,1.16,1],[-.235,1.1,.7],
  [-.22,.72,.35],[-.17,.72,.35],[-.155,1.1,.7],[-.14,1.2,1],[.14,1.2,1],[.155,1.1,.7],
  [.17,.72,.35],[.22,.72,.35],[.235,1.1,.7],[.25,1.16,1],[.44,.86,1],[.48,.72,.92],
  [.5,.45,.8],[.5,-.65,.4],[.46,-.95,.35],[-.46,-.95,.35]
]
const flatSection=[
  [-.5,-.3,.5],[-.5,.3,.8],[-.485,.5,.95],[-.25,.56,1],[0,.58,1],[.25,.56,1],
  [.485,.5,.95],[.5,.3,.8],[.5,-.3,.5],[.48,-.5,.4],[-.48,-.5,.4]
]

// Rubber, NATO and Mesh. Each one loops on the spring bar and ends in the clasp.
// NATO omits the pass below the case to keep the exhibition back visible.
export function flexibleStrap(c:Config,d:Dims,m:Materials,path:CurvePath<Vector3>) {
  const root=new Group()
  const rubber=c.bracelet==='Rubber',wire=c.bracelet==='Mesh'
  const width=strapWidth(c,d)
  const surface=wire ? m.metal(c.outerMetal,'satin').clone()
    : new MeshStandardMaterial({color:c.leather,roughness:rubber ? .7 : .88})
  if(!rubber) {
    const weave=wovenTexture(wire)
    surface.map=weave
    surface.bumpMap=weave
    surface.bumpScale=wire ? .13 : .09
    surface.normalMap=null
  }
  // Cylinders have no color attribute, so they need a separate material.
  const barrel=wire ? m.metal(c.outerMetal,'polished') : surface.clone()
  surface.vertexColors=true
  root.add(new Mesh(sweep(rubber ? rubberSection : flatSection,path,width),surface))
  const radius=rubber ? 1.3 : .9
  const roll=new Mesh(new CylinderGeometry(radius,radius,width(0),28),barrel)
  roll.rotation.z=Math.PI/2
  roll.position.copy(path.getPoint(0))
  root.add(roll)

  const pose=(t:number,z=0)=>{
    const tan=path.getTangent(t)
    return new Matrix4().makeRotationX(Math.atan2(tan.z,tan.y)).setPosition(path.getPoint(t))
      .multiply(new Matrix4().makeTranslation(0,0,z))
  }
  if(rubber) {
    const count=7
    const ribs=new InstancedMesh(new CylinderGeometry(.5,.5,1,14).rotateZ(Math.PI/2),barrel,count)
    ribs.name='Rubber flex ribs'
    for(let i=0;i<count;i++) {
      const t=.16+i*.022
      ribs.setMatrixAt(i,pose(t,.86).scale(new Vector3(width(t)*.88,1,1)))
    }
    root.add(ribs)
  } else if(!wire) {
    for(const t of [.3,.62]) {
      const w=width(t)
      const bars=[
        [w+1.05,.45,0,.86],[w+1.05,.45,0,-.83],
        [.45,2.14,w/2+.3,.015],[.45,2.14,-w/2-.3,.015]
      ].map(([across,depth,x,z])=>new RoundedBoxGeometry(across,1.5,depth,2,.2).translate(x,0,z))
      const keeper=new Mesh(mergeGeometries(bars),m.metal(c.outerMetal,'polished'))
      keeper.name='NATO keeper'
      keeper.applyMatrix4(pose(t))
      root.add(keeper)
    }
  }
  root.traverse(o=>{o.castShadow=o.receiveShadow=true})
  return root
}

export function leatherStrap(c:Config,d:Dims,path:CurvePath<Vector3>) {
  const root=new Group()
  const grain=hideTexture()
  const leather=new MeshStandardMaterial({color:c.leather,roughness:.52,map:grain,bumpMap:grain,bumpScale:.19,vertexColors:true})
  const section=[
    [-.5,-.70,.31],[-.5,.52,.66],[-.488,.72,.69],[-.462,.8,.88],[-.392,.8,.9],
    [-.363,.96,.96],[-.32,1.24,1],[-.25,1.44,1],[-.125,1.56,1],[0,1.61,1],
    [.125,1.56,1],[.25,1.44,1],[.32,1.24,1],[.363,.96,.96],[.392,.8,.9],
    [.462,.8,.88],[.488,.72,.69],[.5,.52,.66],[.5,-.70,.31],[.477,-.97,.32],
    [.42,-1.02,.27],[-.42,-1.02,.27],[-.477,-.97,.32]
  ]
  const length=path.getLength()
  const width=strapWidth(c,d)
  root.add(new Mesh(sweep(section,path,width),leather))
  const roll=new Mesh(new CylinderGeometry(1.43,1.43,width(0),36),
    new MeshStandardMaterial({color:c.leather,map:grain,bumpMap:grain,bumpScale:.15,roughness:.52}))
  roll.rotation.z=Math.PI/2
  roll.position.copy(path.getPoint(0))
  root.add(roll)

  const threads=Math.floor(length/2.38)
  const thread=new MeshStandardMaterial({color:new Color(c.leather).lerp(new Color('#ffdeb2'),.45),roughness:.84})
  const stitches=new InstancedMesh(new SphereGeometry(1,10,7).scale(.096,1.19,.126),thread,threads*2)
  const holes=new InstancedMesh(new SphereGeometry(1,8,6).scale(.13,.14,.073),
    new MeshStandardMaterial({color:new Color(c.leather).multiplyScalar(.18),roughness:.85}),threads*2)
  for(let i=0;i<threads;i++) {
    const t=(i+.5)/threads
    const pt=path.getPoint(t),tan=path.getTangent(t)
    const mat=new Matrix4().makeRotationX(Math.atan2(tan.z,tan.y)).setPosition(pt)
    for(let j=0;j<2;j++) {
      const x=(2*j-1)*width(t)*.43
      stitches.setMatrixAt(2*i+j,mat.clone().multiply(new Matrix4().makeTranslation(x,0,.84)))
      holes.setMatrixAt(2*i+j,mat.clone().multiply(new Matrix4().makeTranslation(x,-1.15,.80)))
    }
  }
  root.add(stitches,holes)
  root.traverse(o=>{o.castShadow=o.receiveShadow=true})
  return root
}
