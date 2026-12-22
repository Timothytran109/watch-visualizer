import {
  BufferGeometry, Color, CylinderGeometry, DataTexture, Float32BufferAttribute, Group,
  InstancedMesh, LinearFilter, LinearMipMapLinearFilter, Matrix4, Mesh, MeshStandardMaterial,
  RepeatWrapping, SphereGeometry, type CurvePath, type Vector3
} from 'three'
import type { Config } from '../config'
import type { Dims } from './shared'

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
  const tex=new DataTexture(pixels,n,n)
  tex.wrapS=tex.wrapT=RepeatWrapping
  tex.magFilter=LinearFilter
  tex.minFilter=LinearMipMapLinearFilter
  tex.generateMipmaps=true
  tex.anisotropy=4
  tex.needsUpdate=true
  return tex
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
  const pos:number[]=[],uv:number[]=[],col:number[]=[],indices:number[]=[]
  const steps=84,segments=section.length
  const length=path.getLength()
  const width=(t:number)=>d.lugWidth-.18-4*(1-(1-Math.min(1,t*1.3))**2)
  for(let i=0;i<=steps;i++) {
    const t=i/steps
    const p=path.getPoint(t),tan=path.getTangent(t)
    for(let j=0;j<segments;j++) {
      const [x,z,ao]=section[j]
      pos.push(x*width(t),p.y-tan.z*z,p.z+tan.y*z)
      col.push(ao,ao,ao)
      uv.push(x*width(t)/14+.5,length*t/12)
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
  root.add(new Mesh(geo,leather))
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
