import {
  CubicBezierCurve3, CurvePath, CylinderGeometry, Group, InstancedMesh,
  Matrix4, Mesh, Vector3, type Material, type BufferGeometry
} from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { TessellateModifier } from 'three/addons/modifiers/TessellateModifier.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import type { Config } from '../config'
import { lugDrop, type Dims, type Materials, type Assembly } from './shared'
import { fittedEnd, linkProfile, riceBead, strapTaper } from './links'
import { flexibleStrap, leatherStrap } from './leather'

const yz=(y:number,z:number)=>new Vector3(0,y,z)

// Close both halves around a nearly round wrist. Sample by arc length rather
// than spline parameter to keep hinge pitches even through the tightest turn.
export function wristPath(d:Dims,leather:boolean) {
  const path=new CurvePath<Vector3>()
  const start=leather ? yz(d.pinY,d.pinZ) : yz(d.lugY,-2.94-lugDrop(d.lugY,d.lugY))
  const side=d.lugY+11.3
  const back=claspZ(d)
  const bend=yz(side,back*.49)
  path.add(new CubicBezierCurve3(start,yz(start.y+6,start.z-3.5),yz(side,back*.27),bend))
  path.add(new CubicBezierCurve3(bend,yz(side,back*.77),yz(27,back+16.5*claspEnd/claspCurve),yz(claspEnd,back)))
  return path
}
// The strap is almost as deep as it is tall, like a watch closed on a stand.
export const claspZ=(d:Dims)=>-1.76*(d.lugY+11.3)
// The strap meets the clasp at this height. The clasp follows a wrist of this radius.
const claspEnd=10.5,claspCurve=45

function batch(parent:Group,geometry:BufferGeometry,material:Material,poses:Matrix4[],name:string) {
  const mesh=new InstancedMesh(geometry,material,poses.length)
  mesh.name=name
  poses.forEach((pose,i)=>mesh.setMatrixAt(i,pose))
  mesh.castShadow=mesh.receiveShadow=true
  parent.add(mesh)
}

function steelLinks(c:Config,d:Dims,m:Materials,path:CurvePath<Vector3>) {
  const half=new Group()
  const jubilee=c.bracelet==='Jubilee'
  const rice=c.bracelet==='Beads of rice'
  const taper=strapTaper(c)
  const length=path.getLength()
  const rows=Math.round(length/(rice ? 3.2 : jubilee ? 3.42 : 5.78))
  const pitch=length/rows
  // The lane count must be odd so both outer lanes share one stagger.
  const rails=rice ? [-.5,-.31,-.2214,-.1329,-.0443,.0443,.1329,.2214,.31,.5] : jubilee ? [-.5,-.255,-.085,.085,.255,.5] : [-.5,-.22,.22,.5]
  const brushed=m.metal(c.outerMetal,'brushed').clone()
  const polished=m.metal(c.centerMetal,'polished').clone()
  brushed.vertexColors=polished.vertexColors=true
  brushed.roughness=.285
  brushed.color.multiplyScalar(.79)
  const columns=[brushed,polished]
  const links:Matrix4[][]=[[],[]]
  const ends:BufferGeometry[][]=[[],[]]
  const pinPoses:Matrix4[]=[],slots:Matrix4[]=[], caps:Matrix4[]=[]
  const nominalWidth=d.lugWidth-.10
  const outerWidth=nominalWidth*(rails[1]-rails[0])-.07
  const centerWidth=nominalWidth*(rails[2]-rails[1])-.07
  const widths=[outerWidth,centerWidth]
  const shapes=[
    linkProfile(outerWidth,pitch-.105,3.10,false),
    rice ? riceBead(centerWidth,pitch-.05,3.1)
      : linkProfile(centerWidth,pitch-.09,jubilee ? 3.38 : 3.23,jubilee)
  ]
  for(let lane=0;lane<rails.length-1;lane++) {
    const outer=lane===0 || lane===rails.length-2
    const type=outer ? 0 : 1
    const offset=lane%2===1 ? 0 : .5
    const left=rails[lane],right=rails[lane+1]
    ends[type].push(fittedEnd(d,left*nominalWidth+.035,right*nominalWidth-.035,(.5-offset)*pitch,!outer))
    for(let row=0;row<rows+(offset===0 ? 1 : 0);row++) {
      // A half-length insert seats the staggered columns inside the clasp.
      const terminal=row===rows
      const t=terminal ? 1-.25/rows : (row+offset)/rows
      const point=path.getPoint(t)
      const tan=path.getTangent(t)
      const width=nominalWidth-taper*(1-(1-Math.min(1,t*1.5))**2)
      const x=(left+right)/2*width
      const pose=new Matrix4().makeRotationX(Math.atan2(tan.z,tan.y)).setPosition(point)
      const body=pose.clone().multiply(new Matrix4().makeTranslation(x,0,outer?0:.06))
      body.scale(new Vector3(((right-left)*width-.07)/widths[type],terminal ? .5 : 1,1))
      links[type].push(body)

      if(outer) {
        const side=Math.sign(x)
        const hardware=pose.clone().multiply(new Matrix4().makeTranslation(side*width/2,-pitch*.20,0))
        caps.push(hardware)
        slots.push(hardware.clone().multiply(new Matrix4().makeTranslation(side*.031,0,0))
          .multiply(new Matrix4().makeRotationX(row*2.4)))
        if(side===1) {
          // Staggered columns share an axle on either side of the joint.
          for(const hinge of [-1,1]) {
            const axle=pose.clone().multiply(new Matrix4().makeTranslation(0,hinge*pitch*.20,0))
            pinPoses.push(axle.scale(new Vector3(width-.15,1,1)))
          }
        }
      }
    }
  }

  for(let type=0;type<2;type++) {
    batch(half,shapes[type],columns[type],links[type],type ? 'Polished center links' : 'Brushed outer links')
    const end=new Mesh(mergeGeometries(ends[type]),columns[type])
    end.name='Fitted end link'
    end.castShadow=end.receiveShadow=true
    half.add(end)
  }
  batch(half,new CylinderGeometry(.45,.45,1,10).rotateZ(Math.PI/2),m.metal(c.outerMetal,'dark'),pinPoses,'Hinge pins')
  batch(half,new CylinderGeometry(.43,.43,.055,18).rotateZ(Math.PI/2),m.metal(c.outerMetal,'polished'),caps,'Pin heads')
  batch(half,new RoundedBoxGeometry(.01,.75,.105,1,.005),m.metal(c.outerMetal,'dark'),slots,'Screw slots')
  return half
}

// Bend a flat plate toward the wrist and turn its normals with it.
function curve(plate:BufferGeometry) {
  const p=plate.getAttribute('position'),n=plate.getAttribute('normal')
  for(let i=0;i<p.count;i++) {
    const y=p.getY(i),slope=y/claspCurve
    p.setZ(i,p.getZ(i)+(y*y-claspEnd**2)/(2*claspCurve))
    const ny=n.getY(i)-slope*n.getZ(i),length=Math.hypot(n.getX(i),ny,n.getZ(i))
    n.setXYZ(i,n.getX(i)/length,ny/length,n.getZ(i)/length)
  }
}

function clasp(c:Config,d:Dims,m:Materials) {
  const root=new Group()
  root.name='Folding clasp'
  // The parts below are placed around a strap end at z -48.
  const offset=claspZ(d)+48
  const split=new TessellateModifier(2.5,6)
  const width=d.lugWidth-3.35+(4-strapTaper(c))
  const brushed=m.metal(c.outerMetal,'brushed'),bright=m.metal(c.outerMetal,'polished')
  const detail=m.metal(c.centerMetal,'polished')
  const shadow=m.metal(c.outerMetal,'dark')
  const plates=new Map<Material,BufferGeometry[]>()
  const part=(w:number,h:number,t:number,x:number,y:number,z:number,r:number,material:Material,angle=0)=>{
    const pieces=plates.get(material) ?? []
    const plate=split.modify(new RoundedBoxGeometry(w,h,t,2,r).rotateZ(angle).translate(x,y,z+offset))
    curve(plate)
    pieces.push(plate)
    plates.set(material,pieces)
  }
  part(width-1.2,23,2.1,0,0,-47.6,.72,shadow)
  part(width,21.6,1.62,0,0,-49.12,.48,brushed)
  part(width+.12,4.5,1.2,0,-8.8,-49.83,.43,detail)
  for(const sign of [-1,1]) {
    part(.62,20,2.76,sign*(width/2-.29),0,-48.2,.26,bright)
    part(1.37,4.28,1.54,sign*(width/2),.7,-47.55,.32,brushed)
    part(.54,4.9,.34,sign*1.13,.35,-50,.12,detail,-sign*.50)
    part(.39,2.34,.34,sign*.54,1.54,-50,.10,detail,-sign*.50)
  }
  // Folded blades and their pivot shafts are visible through the wrist loop.
  for (const sign of [-1,1]) {
    part(1.7,19.9,.68,sign*(width/2-2.46),0,-46.33,.24,shadow)
    part(.19,17.5,.21,sign*(width/2-1.86),0,-46.00,.08,bright)
    part(width-3.2,1.18,.88,0,sign*9.45,-46.41,.38,shadow)
  }
  for(const [material,shapes] of plates) {
    const body=new Mesh(mergeGeometries(shapes),material)
    body.castShadow=body.receiveShadow=true
    root.add(body)
  }
  return root
}

export function createBracelet(c:Config,d:Dims,m:Materials):Assembly {
  const root=new Group()
  root.name=c.bracelet
  const isLeather=c.bracelet==='Leather'
  const flexible=c.bracelet==='Rubber' || c.bracelet==='NATO' || c.bracelet==='Mesh'
  const path=wristPath(d,isLeather || flexible)
  const top=isLeather ? leatherStrap(c,d,path)
    : flexible ? flexibleStrap(c,d,m,path) : steelLinks(c,d,m,path)
  const bottom=top.clone()
  bottom.rotation.z=Math.PI
  const buckle=clasp(c,d,m)
  root.add(top,bottom,buckle)
  return {
    root,
    update(_seconds,_night,explode) {
      top.position.y=explode*13
      bottom.position.y=-explode*13
      buckle.position.z=-explode*10
    }
  }
}
