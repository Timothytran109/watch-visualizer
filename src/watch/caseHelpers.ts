import * as T from 'three'

export const tau = Math.PI * 2
type Profile = [radius: number, depth: number][]

/** Turn a radius / height profile about the watch axis. Counterclockwise in section. */
export function turn(parent: T.Group, mat: T.Material, profile: Profile, segments = 144) {
  const points = profile.map(([x,y]) => new T.Vector2(x,y))
  // Short support rings keep machined chamfers crisp under interpolation.
  const path = [points[0]]
  for (let i=1; i<points.length; i++) {
    const a = points[i-1], b = points[i]
    const t = Math.min(.28, .013 / a.distanceTo(b))
    if (t < .28) path.push(a.clone().lerp(b,t), b.clone().lerp(a,t))
    path.push(b)
  }
  const geo = new T.LatheGeometry(path,segments).rotateX(Math.PI/2)
  const mesh = new T.Mesh(geo,mat)
  parent.add(mesh)
  return mesh
}

/** Build the teeth as adjacent cross sections. Each facet has its own plane normal.
 *  Points are [radius, height, crest radial displacement, crest height]. */
export function knurl(parent:T.Group, mat:T.Material, count:number,
  section:[number,number,number,number][], flat = .085) {
  const positions:number[] = [], uv:number[] = []
  const pitch = tau/count
  const steps = [[0,0],[flat,0],[.5-flat,1],[.5+flat,1],[1-flat,0],[1,0]]
  for (let i = 0; i < count; i++) {
    const push = (step:number, p:number) => {
      const [s,f] = steps[step]
      const [radius, z, dr, dz] = section[p]
      const angle = pitch*(i+s)
      const r = radius+dr*f
      positions.push(r*Math.cos(angle),r*Math.sin(angle),z+dz*f)
      uv.push((i+s)/count,p/(section.length-1))
    }
    for (let k = 0; k<steps.length-1; k++) {
      for (let j = 0; j<section.length-1; j++) {
        push(k,j); push(k+1,j); push(k,j+1)
        push(k,j+1); push(k+1,j); push(k+1,j+1)
      }
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geo.computeVertexNormals()
  parent.add(new T.Mesh(geo,mat))
}

export function ring(parent:T.Group,mat:T.Material, radius:number, tube:number, z:number) {
  const mesh = new T.Mesh(new T.TorusGeometry(radius,tube,8,128),mat)
  mesh.position.z = z
  parent.add(mesh)
  return mesh
}

export function disk(parent:T.Group, mat:T.Material, r:number, z:number, height:number, sides=64) {
  const geo = new T.CylinderGeometry(r,r,height,sides).rotateX(Math.PI/2)
  const mesh = new T.Mesh(geo,mat)
  mesh.position.z = z
  parent.add(mesh)
  return mesh
}

export function printRing(parent:T.Group,r:number,inner:number,z:number,draw:(ctx:CanvasRenderingContext2D)=>void) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 1024
  const ctx = canvas.getContext('2d')!
  ctx.translate(512,512)
  ctx.scale(512/r,512/r)
  draw(ctx)
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  const mat = new T.MeshStandardMaterial({map,transparent:true,depthWrite:false,roughness:.48,metalness:.32})
  const mesh = new T.Mesh(new T.RingGeometry(inner,r,144),mat)
  mesh.position.z = z
  parent.add(mesh)
  return mesh
}
