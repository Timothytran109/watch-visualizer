import * as T from 'three'
import { hasDate, type Config } from '../config'
import type { Dims } from './shared'
import { tau, turn } from './caseHelpers'

/** Low-reflectance coated crystal. Preserve dial detail without a second scene render.
 *  The optional date lens below uses a transmission pass for actual magnification. */
export function sapphire() {
  const mat = new T.MeshPhysicalMaterial({
    transparent:true, depthWrite:false, color:0x111c2b, roughness:.065, ior:1.76,
    specularColor:0xc3dcff, opacity:.13
  })
  mat.onBeforeCompile = shader => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      `float grazing = 1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0);
       // The coating leaves a weak blue reflection face-on and a neutral one at the rim.
       outgoingLight *= mix(vec3(.74, .84, 1.0), vec3(1.0), grazing * grazing);
       // Keep oblique views clear, then let only strong reflections gain a little coverage.
       float glint = max(outgoingLight.r, max(outgoingLight.g, outgoingLight.b));
       diffuseColor.a = opacity + 0.72 * pow(grazing, 4.0) + 0.1 * smoothstep(0.8, 2.4, glint);
       #include <opaque_fragment>`
    )
  }
  return mat
}

function lensGeometry(x:number, top:(r:number)=>number) {
  // A shallow convex superellipse, conforming to either face of the sapphire.
  const positions:number[] = [x,0,top(x)+1.08]
  const indices:number[] = []
  const segments = 72
  for(let i = 1; i<=17; i++) {
    const t = Math.min(i/16,1)
    for(let j = 0; j<segments; j++) {
      const a = tau*j/segments
      const dx = Math.cos(a), dy = Math.sin(a)
      const radius = t/Math.pow(dx**4 + dy**4,.25)
      const u = x + radius*dx*2.21, v = radius*dy*1.64
      const height = i===17 ? 0 : 1.08 - .137*((u-x)**2+v*v)
      positions.push(u,v,top(Math.hypot(u,v))+height)
      const index = 1+(i-1)*segments+j
      const next = 1+(i-1)*segments+(j+1)%segments
      if (i===1) indices.push(0,index,next)
      else indices.push(index-segments,index,next,next,next-segments,index-segments)
    }
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  return geometry
}

export function createCrystal(c:Config,d:Dims) {
  const group = new T.Group()
  const r = d.crystalR
  const rise = c.crystal==='Flat' ? 0 : 1.42
  const height = (x:number) => rise*(1-(x/r)**2)
  const upper = (x:number) => 3.35+height(x)
  const section:[number,number][] = []
  const n = rise ? 36 : 1
  for (let i=0; i<=n; i++) {
    const x = (r-.09)*i/n
    section.push([x,2.2+height(x)])
  }
  section.push([r,2.29],[r,3.16],[r-.045,3.24])
  for (let i=n; i>=0; i--) {
    const x = (r-.16)*i/n
    section.push([x,upper(x)])
  }
  turn(group,sapphire(),section,160).renderOrder = 5
  if(c.magnifier && hasDate(c)) {
    const lens = new T.Mesh(lensGeometry(d.dialR*.765,upper),new T.MeshPhysicalMaterial({
      color:0xf9fdff,roughness:.005,ior:1.76,transmission:1,thickness:3.1,specularIntensity:.62,
      specularColor:0xd2deff
    }))
    group.add(lens)
  }
  return group
}
