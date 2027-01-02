import * as T from 'three'
import { createCase } from '../watch/case'
import { createDial } from '../watch/dial'
import { createBracelet } from '../watch/bracelet'
import { dimensions, type Assembly } from '../watch/shared'
import { CameraRig } from './camera'
import { StudioLight } from './light'
import { disposeTree, metals } from './materials'
import type { Config } from '../config'
import { newSession, type Quality, type Session } from '../session'

export { qualities, newSession, type Quality, type Session } from '../session'

const components = [
  { build:createCase, keys:['size','caseShape','crownPosition','crownGuards','insertColor','insertSecond','insertMaterial','insertScale','chapterRing','caseMetal','bezel','bezelMetal','crystal','magnifier','movement','branding','brand'] },
  { build:createBracelet, keys:['size','bracelet','taper','outerMetal','centerMetal','leather'] },
  { build:createDial, keys:['size','movement','gmtOffset','openHeart','dial','finish','hands','secondHand','handMetal','hourColor','minuteColor','secondColor','indices','indexMetal','handPigment','handGlow','indexPigment','indexGlow','lume','branding','brand','secondary','manualSecondary','ink','date','weekday','artwork','artScale','artRotation'] }
] satisfies {build:typeof createCase, keys:(keyof Config)[]}[]

export interface StudioEvents {
  ready?:()=>void // once, after the first frame with a configured watch is drawn
  lost?:()=>void // once, when the graphics context is lost or drawing fails
}

export class Studio {
  readonly renderer:T.WebGLRenderer
  readonly rig:CameraRig
  private scene=new T.Scene()
  private lights:StudioLight
  private lastConfig?:Config
  private assemblies:Assembly[]=[]
  private canvas:HTMLCanvasElement
  private resize:ResizeObserver
  private session=newSession
  private lastFrame=performance.now()
  private explode=0
  private previousTime=-1
  private fixedSeconds=0
  private elapsed=0
  private invalid=true
  private drawUntil=0
  private quality:Quality='Balanced'
  private pixelRatio=1
  private events:StudioEvents
  private ready=false
  private stopped=false // the context was lost or the studio was disposed
  constructor(canvas:HTMLCanvasElement,zoom:(n:number)=>void,events:StudioEvents={}){
    this.canvas=canvas
    this.events=events
    const renderer=this.renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true,powerPreference:'high-performance'})
    renderer.toneMapping=T.ACESFilmicToneMapping
    renderer.shadowMap.enabled=true
    renderer.shadowMap.type=T.PCFShadowMap
    this.rig=new CameraRig(canvas,zoom)
    this.lights=new StudioLight(renderer,this.scene)
    this.resize=new ResizeObserver(()=>this.setSize())
    this.resize.observe(canvas)
    this.setSize()
    canvas.addEventListener('webglcontextlost',this.lose)
    renderer.setAnimationLoop(()=>{
      try{this.render()}catch(error){
        console.error(error)
        this.fail()
      }
    })
  }
  // A stopped studio never draws again. The app replaces it on a new canvas.
  private stop(){
    this.stopped=true
    this.canvas.removeEventListener('webglcontextlost',this.lose)
    this.renderer.setAnimationLoop(null)
    this.resize.disconnect()
  }
  private lose=(e:Event)=>{
    e.preventDefault()
    this.fail()
  }
  private fail(){
    this.stop()
    this.events.lost?.()
  }
  private setSize(){
    this.rig.resize()
    this.pixelRatio=this.quality==='Ultra'?2:this.quality==='Performance'?1:Math.min(1.65,Math.max(1.35,devicePixelRatio))
    this.renderer.setPixelRatio(this.pixelRatio)
    this.renderer.setSize(Math.max(this.canvas.clientWidth,1),Math.max(this.canvas.clientHeight,1),false)
    this.invalid=true
  }
  configure(config:Config){
    if(this.stopped)return
    const prev=this.lastConfig
    components.forEach(({build,keys},i)=>{
      if(prev && keys.every(k=>prev[k]===config[k]))return
      const assembly=build(config,dimensions(config),metals())
      if(this.assemblies[i])disposeTree(this.assemblies[i].root)
      this.assemblies[i]=assembly
      assembly.root.traverse(obj=>{
        if(!(obj instanceof T.Mesh))return
        const mat=Array.isArray(obj.material)?obj.material[0]:obj.material
        if(mat.transparent || mat.transmission>0 || mat.isMeshBasicMaterial) return
        obj.castShadow=true
        obj.receiveShadow=true
      })
      this.scene.add(assembly.root)
    })
    this.lastConfig=config
    this.invalid=true
  }
  settings(s:Session){
    if(this.stopped)return
    if(s.quality!==this.quality){
      this.quality=s.quality
      this.setSize()
    }
    if(s.time!==this.session.time||this.previousTime<0){
      const [h,m]=s.time.split(':').map(Number)
      this.fixedSeconds=h*3600+m*60+38
      this.previousTime=this.fixedSeconds
    }
    if(s.light.angle!==this.session.light.angle||s.view!==this.session.view)this.invalid=true
    if(s.light!==this.session.light||s.live!==this.session.live||s.time!==this.session.time)
      this.drawUntil=performance.now()+1700
    this.session=s
  }
  private render=()=>{
    if(this.stopped)return
    const now=performance.now()
    const dt=Math.min(.12,(now-this.lastFrame)*.001)
    this.lastFrame=now
    this.elapsed+=dt
    const s=this.session
    const t=1-Math.exp(-dt*6)
    this.lights.update(s.light,t)
    this.renderer.toneMappingExposure=s.light.exposure
    const date=new Date()
    const seconds=s.live?date.getHours()*3600+date.getMinutes()*60+date.getSeconds()+date.getMilliseconds()/1000:this.fixedSeconds
    const animating=Math.abs(s.explode-this.explode)>.0001
    this.explode=animating?T.MathUtils.lerp(this.explode,s.explode,t):s.explode
    this.rig.update(dt,s.auto,this.explode)
    const heart=this.lastConfig?.movement==='NH38'&&this.lastConfig.openHeart
    const backVisible=this.rig.camera.position.z < -4 || this.explode>0
    // The rotor is hidden in an assembled frontal view. Let the GPU rest while
    // a stationary photography pose is on screen, retaining live camera input.
    if(!this.invalid&&!this.rig.moving&&!s.live&&!s.auto&&!heart&&!backVisible&&
       !animating&&now>this.drawUntil)return
    this.assemblies.forEach((part,i)=>{
      part.root.visible=i!==1||s.view!=='Back'
      part.update?.(seconds,this.lights.night,this.explode,this.elapsed)
    })
    this.renderer.shadowMap.autoUpdate=false
    this.renderer.shadowMap.needsUpdate=this.invalid||animating||s.live||this.previousTime!==seconds
    this.invalid=false
    this.previousTime=seconds
    this.renderer.render(this.scene,this.rig.camera)
    if(!this.ready&&this.lastConfig&&!this.contextLost()){
      this.ready=true
      this.events.ready?.()
    }
  }
  // The browser reports a loss some time after drawing stops working.
  private contextLost(){return this.stopped||this.renderer.getContext().isContextLost()}
  async snapshot(background:string,side=3200){
    if(this.contextLost())throw new Error('The graphics context is not available')
    const {canvas,renderer}=this
    const scale=side/Math.max(canvas.clientWidth,canvas.clientHeight)
    const out=document.createElement('canvas')
    const ctx=out.getContext('2d')!
    try{
      renderer.setPixelRatio(scale)
      out.width=canvas.width
      out.height=canvas.height
      this.invalid=true
      this.render()
      if(this.contextLost())throw new Error('The graphics context is not available')
      ctx.fillStyle=background
      ctx.fillRect(0,0,out.width,out.height)
      ctx.drawImage(canvas,0,0)
    } finally{
      if(!this.stopped&&!this.contextLost()){
        renderer.setPixelRatio(this.pixelRatio)
        this.invalid=true
        this.render()
      }
    }
    return new Promise<Blob>((resolve,reject)=>out.toBlob(b=>b?resolve(b):reject(new Error('Image encoding failed')),'image/png'))
  }
  dispose(){
    this.stop()
    this.rig.dispose()
    this.lights.dispose()
    disposeTree(this.scene)
    this.renderer.dispose()
  }
}
