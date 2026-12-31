import * as T from 'three'
import type { Materials } from '../watch/shared'

const alloys = { Steel:0xe1e5eb, 'Yellow gold':0xf6c375, 'Rose gold':0xefad91 }
// The brushed value is divided by the 0.9 mean of its response map.
const roughness = { brushed:.35, satin:.235, polished:.105, dark:.3 }

// Long directional scratches with low amplitude and mipmaps for subpixel detail.
// The response variant is inverted: darker scratches scatter light more widely.
function grain(response=false) {
  let seed=3456
  const rnd = () => (seed=Math.imul(seed,16807)>>>0)/4294967296
  const w=512,h=64, data=new Uint8Array(w*h*4)
  for(let x=0;x<w;x++){
    let shade=.92+.08*rnd()
    for(let y=0;y<h;y++){
      const i=(x+w*y)*4
      shade=.89*shade+.11*(.90+.10*rnd())
      const value=shade-.09*rnd()
      data[i]=data[i+1]=data[i+2]=Math.floor(255*(response?1.8-value:value))
      data[i+3]=255
    }
  }
  const map=new T.DataTexture(data,w,h)
  map.wrapS=map.wrapT=T.RepeatWrapping
  map.anisotropy=4
  map.generateMipmaps=true
  map.minFilter=T.LinearMipMapLinearFilter
  map.magFilter=T.LinearFilter
  map.needsUpdate=true
  return map
}

export function metals(): Materials {
  const cache=new Map<string,T.MeshStandardMaterial>()
  let map:T.DataTexture|undefined, response:T.DataTexture|undefined
  return {
    metal(type,finish='polished'){
      const id=type+finish
      let material=cache.get(id)
      if(!material){
        const brushed=finish==='brushed'
        material = new T.MeshPhysicalMaterial({
          color:new T.Color(alloys[type]).multiplyScalar(finish==='dark'?.16:1),
          metalness:.99, roughness:roughness[finish],
          anisotropy:brushed?.48:0, anisotropyRotation:Math.PI/2,
          map:brushed?(map??=grain()):null,
          roughnessMap:brushed?(response??=grain(true)):null
        })
        cache.set(id,material)
      }
      return material
    }
  }
}

export function disposeTree(root:T.Object3D){
  const materials=new Set<T.Material>(), textures=new Set<T.Texture>(), geometries=new Set<T.BufferGeometry>()
  root.traverse(obj=>{
    if(obj instanceof T.InstancedMesh) obj.dispose()
    if(obj instanceof T.Mesh || obj instanceof T.Line || obj instanceof T.Points || obj instanceof T.Sprite){
      if(!(obj instanceof T.Sprite)) geometries.add(obj.geometry)
      for(const mat of Array.isArray(obj.material)?obj.material:[obj.material])materials.add(mat)
    }
  })
  materials.forEach(mat=>{
    for(const val of Object.values(mat)) if(val instanceof T.Texture)textures.add(val)
    mat.dispose()
  })
  textures.forEach(tex=>tex.dispose())
  geometries.forEach(geo=>geo.dispose())
  root.removeFromParent()
}
