import * as T from 'three'
import type { Config, Metal } from '../config'
import type { Assembly, Dims, Materials } from './shared'
import { knurl, ring, turn } from './caseHelpers'
import { createBezel } from './bezel'
import { createCrystal } from './crystal'
import { createMovement } from './movement'

/** Sweep a chamfered section down the wrist. The inner faces stay parallel
 * beyond the round case so both end links can sit between the lugs. */
function lugs(root:T.Group,d:Dims,m:Materials,metal:Metal) {
  const L = d.lugY
  const stations = Array.from({length:29},(_,i)=>4+(L-4-.24)*i/28)
  stations.push(L-.09,L-.025,L)
  const sections = stations.map(y=>{
    const t = (y-4)/(L-4)
    const inner = Math.max(d.lugWidth/2,Math.sqrt(Math.max(0,(d.r-1.36)**2-y*y)))
    const outer = T.MathUtils.lerp(d.r-.49,d.lugWidth/2+2.6,t*(.77+.23*t))
    const cut = Math.max(0,y-L+.24)
    const u = inner+cut*.49,v = outer-cut*.58
    const top = .69-1.27*t**2-cut
    const base = -4.46-.89*t*t+cut
    return [
      [u+.15,top-.09],[u+.24,top-.06],[v-.43,top],[v-.35,top-.025],
      [v-.045,top-.295],[v,top-.375],[v+.018,top-.6],[v-.09,base+.47],
      [v-.16,base+.28],[v-.39,base+.05],[v-.48,base],[u+.22,base],
      [u+.06,base+.12],[u,base+.235],[u,top-.24],[u+.15,top-.09]
    ]
  })
  const positions:number[] = [], uv:number[] = []
  const indices:number[][] = [[],[]]
  for (const sx of [-1,1]) for (const sy of [-1,1]) {
    const face = (kind:number,a:number,b:number,c:number) =>
      sx*sy>0 ? indices[kind].push(a,b,c) : indices[kind].push(a,c,b)
    const add = (i:number,j:number) => {
      const [x,z] = sections[i][j]
      positions.push(sx*x,sy*stations[i],z)
      uv.push(x/5,stations[i]/15)
    }
    for (let j=0;j<sections[0].length-1;j++) {
      const kind = j===1 || j===10 ? 1:0
      for (let i=0;i<sections.length;i++) {
        const k = positions.length/3
        add(i,j); add(i,j+1)
        if(i) {
          face(kind,k-2,k-1,k)
          face(kind,k,k-1,k+1)
        }
      }
    }
    const start = positions.length/3
    for (let j=0;j<sections[0].length-1;j++) {
      add(sections.length-1,j)
      if(j>=2) face(1,start,start+j-1,start+j)
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geo.setIndex(indices.flat())
  geo.addGroup(0,indices[0].length,0)
  geo.addGroup(indices[0].length,indices[1].length,1)
  geo.computeVertexNormals()
  root.add(new T.Mesh(geo,[m.metal(metal),m.metal(metal,'brushed')]))
}

function crown(root:T.Group,d:Dims,m:Materials,metal:Metal) {
  const group = new T.Group()
  root.add(group)
  group.position.set(d.r-.22,0,-2.12)
  group.rotation.y = Math.PI/2
  const bright = m.metal(metal)
  const shadow = m.metal(metal,'dark')
  turn(group,shadow,[[1.62,-.31],[1.62,.65],[0,.65]],72)
  turn(group,bright,[[1.58,-.17],[1.93,-.17],[1.97,.26],[1.79,.42],[1.58,.42]],72)
  turn(group,bright,[
    [0,.55],[2.52,.55],[2.65,.63],[2.68,.85],[2.58,1.01],
    [2.58,2.59],[2.65,2.63],[2.64,2.77],[2.57,2.87],[2.27,3.03],[2.02,3.07],
    [1.91,3.00],[0,3.00]
  ],96)
  knurl(group,bright,38,[
    [2.57,.8,0,0],[2.68,.94,.145,.09],[2.68,2.54,.145,-.09],[2.57,2.72,0,0]
  ],.085)
  ring(group,shadow,1.92,.023,3.015)
  // Raised maker's insignia on the crown.
  const shape = new T.Shape()
  shape.moveTo(-1.36,.84)
  for(const [x,y] of [[-.75,.84],[0,-.54],[.75,.84],[1.36,.84],[0,-1.36]]) shape.lineTo(x,y)
  shape.closePath()
  const stamp = new T.Mesh(new T.ExtrudeGeometry(shape,{
    depth:.09,bevelSize:.035,bevelThickness:.035,bevelSegments:2
  }),bright)
  stamp.position.z = 3.001
  group.add(stamp)
}

export function createCase(c:Config,d:Dims,m:Materials):Assembly {
  const root = new T.Group()
  const metal = c.caseMetal==='Two-tone' ? 'Steel' : c.caseMetal
  const r = d.r, a = d.dialR, b = d.crystalR
  const bright = m.metal(metal)
  const shadow = m.metal(metal,'dark')
  turn(root,bright,[
    [a+.06,-5.04],[r-1.5,-5.04],[r-1.08,-4.97],[r-.34,-4.48],[r-.14,-4.21],
    [r-.03,-3.79],[r+.04,-2.46],[r+.02,-.91],[r-.05,.17],[r-.15,.47],
    [r-.48,.76],[r-.78,.84],[r-.78,1.01],[a+.06,1.01],[a+.06,-5.04]
  ],192)
  ring(root,shadow,r-.6,.12,.94)
  lugs(root,d,m,metal)
  crown(root,d,m,c.caseMetal==='Two-tone'?'Yellow gold':metal)

  const rehaut = new T.Group()
  turn(rehaut,m.metal(metal,'satin'),[
    [a,-.03],[a+.32,-.03],[a+.32,1.035],[b,1.035],[b,2.19],
    [b-.14,2.19],[b-.23,2.13],[a+.07,.21],[a,.13],[a,-.03]
  ])
  ring(rehaut,bright,a+.018,.042,.117)
  ring(rehaut,shadow,b-.064,.045,2.186)

  const bezel = createBezel(c,d,m)
  const crystal = createCrystal(c,d)
  const {movement,rotor,back,animate} = createMovement(c,d,m)
  root.add(rehaut,bezel,crystal,movement,rotor,back)
  root.name = 'Case assembly'
  return {root,update:(_seconds,_night,explode,elapsed)=>{
    rehaut.position.z = 5*explode
    bezel.position.z = 15*explode
    crystal.position.z = 23*explode
    movement.position.z = -7*explode
    rotor.position.z = -12*explode
    back.position.z = -18*explode
    animate(elapsed)
  }}
}
