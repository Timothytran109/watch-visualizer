import * as T from 'three'
import type { View } from '../session'

export { views, type View } from '../session'

interface Pose {
  yaw:number
  pitch:number
  roll:number
  y:number
  z:number
  height:number
  width:number // the least width to keep in frame, in millimetres
  spread:number // extra width when the watch is fully exploded
}
export type Framing=Pose&{zoom:number}
const poses:Record<View,Pose>={
  Perspective:{yaw:.35,pitch:-.145,roll:-.40,y:0,z:-22,height:87,width:58,spread:0},
  Front:{yaw:0,pitch:0,roll:0,y:0,z:0,height:83,width:0,spread:0},
  Side:{yaw:1.55,pitch:-.07,roll:0,y:0,z:-31,height:86,width:76,spread:44},
  Back:{yaw:Math.PI-.16,pitch:-.08,roll:0,y:0,z:-4,height:55,width:0,spread:0},
  Macro:{yaw:.06,pitch:-.14,roll:0,y:0,z:0,height:33,width:0,spread:0},
  Bracelet:{yaw:.68,pitch:-.72,roll:-.3,y:-23,z:-7,height:33,width:0,spread:0}
}
const clamp=T.MathUtils.clamp
export class CameraRig {
  camera=new T.PerspectiveCamera(20,1,.4,1400)
  private goal={...poses.Perspective}
  private pose={...this.goal}
  moving=false
  private drag=new Map<number,{x:number,y:number}>()
  private frameTop=0
  private frameBottom=0
  private zoom=1
  private targetZoom=1
  private target=new T.Vector3()
  private canvas:HTMLCanvasElement
  private onInput:(zoom:number)=>void
  private handlers=new AbortController()
  constructor(canvas:HTMLCanvasElement,onInput:(zoom:number)=>void){
    this.canvas=canvas
    this.onInput=onInput
    const {signal}=this.handlers
    canvas.addEventListener('pointerdown',e=>{
      canvas.setPointerCapture(e.pointerId)
      this.drag.set(e.pointerId,{x:e.clientX,y:e.clientY})
    },{signal})
    canvas.addEventListener('pointermove',e=>{
      const prev=this.drag.get(e.pointerId)
      if(!prev)return
      const next={x:e.clientX,y:e.clientY}
      const other=[...this.drag].find(([id])=>id!==e.pointerId)?.[1]
      if(other){
        const dist=(p:typeof next)=>Math.hypot(p.x-other.x,p.y-other.y)
        this.setZoom(this.targetZoom*dist(next)/Math.max(1,dist(prev)))
      }else{
        const scale=4/Math.min(canvas.clientWidth,canvas.clientHeight)
        this.goal.yaw-=(next.x-prev.x)*scale
        this.goal.pitch=clamp(this.goal.pitch+(next.y-prev.y)*scale,-1.48,1.48)
        this.onInput(this.targetZoom)
      }
      this.drag.set(e.pointerId,next)
    },{signal})
    canvas.addEventListener('lostpointercapture',e=>this.drag.delete(e.pointerId),{signal})
    canvas.addEventListener('wheel',e=>{
      e.preventDefault()
      this.setZoom(this.targetZoom*Math.exp(-e.deltaY*.0016*(e.deltaMode===1?16:1)))
    },{signal,passive:false})
  }
  // Carries the exact view to the studio that replaces this one.
  current():Framing{return {...this.goal,zoom:this.targetZoom}}
  restore({zoom,...pose}:Framing){
    this.goal={...pose}
    this.pose={...pose}
    this.zoom=this.targetZoom=zoom
  }
  resize(){
    const css=getComputedStyle(this.canvas)
    this.frameTop=Number(css.getPropertyValue('--frame-top'))
    this.frameBottom=Number(css.getPropertyValue('--frame-bottom'))
  }
  setZoom(value:number){
    this.targetZoom=clamp(value,.55,3.8)
    this.onInput(this.targetZoom)
  }
  go(view:View){
    this.goal={...poses[view]}
    // Build from the nearest equivalent azimuth so a reset never unwinds several turns.
    this.goal.yaw+=Math.round((this.pose.yaw-this.goal.yaw)/(2*Math.PI))*2*Math.PI
    this.setZoom(1)
  }
  update(dt:number,auto:boolean,explode:number){
    if(auto)this.goal.yaw+=dt*.29
    const p=this.pose
    const t=1-Math.exp(-dt*(this.drag.size?26:8))
    for(const k of Object.keys(p) as (keyof Pose)[]) p[k]=T.MathUtils.lerp(p[k],this.goal[k],t)
    this.zoom=T.MathUtils.lerp(this.zoom,this.targetZoom,t)
    this.moving=Math.abs(this.zoom-this.targetZoom)>.0001 ||
      (Object.keys(p) as (keyof Pose)[]).some(k=>Math.abs(this.goal[k]-p[k])>.0001)
    const width=Math.max(1,this.canvas.clientWidth),height=Math.max(1,this.canvas.clientHeight)
    const safeHeight=Math.max(1,height-this.frameTop-this.frameBottom)
    const aspect=width/safeHeight
    const frame=Math.max(1,Math.min(1.12,.78/aspect))
    const h=Math.max((p.height+explode*28)*frame,(p.width+explode*p.spread)/aspect)/this.zoom
    const dist=h/(2*Math.tan(Math.PI/18))
    const camera=this.camera
    this.target.set(0,p.y,p.z)
    camera.position.set(Math.sin(p.yaw)*Math.cos(p.pitch),Math.sin(p.pitch),Math.cos(p.yaw)*Math.cos(p.pitch)).multiplyScalar(dist).add(this.target)
    camera.lookAt(this.target)
    camera.rotateZ(-p.roll)
    // Frame between the controls, but keep drawing behind them at close zoom.
    camera.setViewOffset(width,safeHeight,0,-this.frameTop,width,height)
  }
  dispose(){this.handlers.abort()}
}
