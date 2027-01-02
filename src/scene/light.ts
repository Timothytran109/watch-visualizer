import * as T from 'three'

export const environments = ['Studio','Daylight','Overcast','Warm indoor','Golden hour','Dark studio','Darkness'] as const
export type Environment=typeof environments[number]
export interface LightOptions {
  environment:Environment
  intensity:number
  exposure:number
  angle:number
  rotation:number
  background:string
}
export const defaultLight:LightOptions={environment:'Studio',intensity:1,exposure:1,angle:135,rotation:0,background:''}

const presets = {
  // Ambient reflections, key strength, key temperature, fill temperature, night fraction, backdrop
  Studio:[.68,1.32,0xfff8ed,0xecf3ff,0,'#e9e8e4'],
  Daylight:[1.2,1.7,0xfff8ed,0xc4dcff,0,'#e0e6eb'],
  Overcast:[1.1,.27,0xddecff,0xdbedff,0,'#d2d6d8'],
  'Warm indoor':[.62,1.42,0xffbf83,0xffd9a1,.06,'#d6c5b0'],
  'Golden hour':[.69,2.1,0xffa253,0xffbc84,.06,'#cfad8a'],
  'Dark studio':[.21,.55,0xcfdffe,0x889ade,.64,'#25292f'],
  Darkness:[0,0,0x000000,0x000000,1,'#050709']
} as const
export const backdrop=(e:Environment)=>presets[e][5]

// The key light and its shadow box, in millimetres. The camera keeps the watch axis
// upright, so at every light angle the strap loop hangs below the dial in the map.
// The box sits low to hold the clasp.
const keyRise=70, keyFront=83
const shadowBox={half:42,drop:17,near:5,far:200}
// The bezel casts on the lugs and fitted end links from more than `gap` away toward
// the light. In the zone around them, such far shade blurs by about one flute. It
// fades in from `dial` to `rim` and out from `lugs` to `links`, all measured from the
// watch center. The dial and nearly all of the bracelet keep the stock filter.
const shade={soft:.65,gap:.6,dial:16.5,rim:18,lugs:24,links:28}

// Three.js filters every occluder with one radius, and a wide radius makes sloped
// surfaces shade themselves. Testing the same depth map again with the receiver
// raised by the gap separates far occluders from near ones, without another pass.
// This applies to every 2D shadow. The key light is the only one that casts here.
function gradePenumbra(){
  const chunk=T.ShaderChunk.shadowmap_pars_fragment
  if(chunk.includes('float zone'))return // already applied before a hot reload
  // The graded filter uses the names in this block, so all of it has to match.
  const tap=(i:number)=>`texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( ${i}, 5, phi ) * radius, shadowCoord.z ) )`
  const expected=`vec2 texelSize = vec2( 1.0 ) / shadowMapSize; vec2 radius = shadowRadius * texelSize;
    float phi = interleavedGradientNoise( gl_FragCoord.xy ) * PI2; shadow = ( ${[0,1,2,3,4].map(tap).join(' + ')} ) * 0.2;`
  const tidy=(glsl:string)=>glsl.replace(/\/\/.*/g,'').replace(/\s+/g,' ')
  const start=chunk.indexOf('vec2 texelSize'), sum=chunk.indexOf('shadow = (\n',start)
  const end=chunk.indexOf('* 0.2;',sum)+6
  if(start<0||sum<0||tidy(chunk.slice(start,end))!==tidy(expected)){
    console.warn('Unsupported Three.js shadow filter. Using the stock filter.')
    return
  }
  const {half,drop,near,far}=shadowBox
  const depth=far-near, f=(n:number)=>n.toFixed(6)
  T.ShaderChunk.shadowmap_pars_fragment=chunk.slice(0,sum)+`
    #ifndef USE_REVERSED_DEPTH_BUFFER
    vec3 fromCenter=vec3((shadowCoord.xy-vec2(0.5,${f(.5+drop/half/2)}))*${f(half*2)},shadowCoord.z*${f(depth)}-${f(Math.hypot(keyRise,keyFront)-near)});
    float reach=length(fromCenter);
    float zone=smoothstep(${f(shade.dial)},${f(shade.rim)},reach)*(1.0-smoothstep(${f(shade.lugs)},${f(shade.links)},reach));
    if(zone>0.0){
      float raised=shadowCoord.z-${f(shade.gap/depth)};
      vec2 wide=mix(radius,vec2(${f(shade.soft/half/2)}),zone);
      float close=0.0, distant=0.0;
      for(int i=0;i<5;i++){
        vec2 p=shadowCoord.xy+vogelDiskSample(i,5,phi)*radius;
        close+=texture(shadowMap,vec3(p,raised))-texture(shadowMap,vec3(p,shadowCoord.z));
      }
      for(int i=0;i<12;i++)
        distant+=texture(shadowMap,vec3(shadowCoord.xy+vogelDiskSample(i,12,phi)*wide,raised));
      shadow=(1.0-close/5.0)*distant/12.0;
    } else
    #endif
    `+chunk.slice(sum)
}
gradePenumbra()

// Linear radiance, in an equirectangular image. The gridded strip lights,
// black flags and large graduated scrims are reflected in machined edges.
function studioMap(){
  const W=1024,H=512,data=new Uint16Array(W*H*4)
  const half=T.DataUtils.toHalfFloat
  for(let j=0;j<H;j++){
    const lat=(j+.5)/H*Math.PI-Math.PI/2
    const y=Math.sin(lat), radius=Math.cos(lat)
    for(let i=0;i<W;i++){
      const a=((i+.5)/W-.5)*2*Math.PI
      const x=Math.cos(a)*radius,z=Math.sin(a)*radius
      const u=x+.23*y,v=y-.23*x
      let power=.018+.12*(y+1)**2
      // Bright sources in front and on the rim, black cards between.
      if(z>0){
        power=.03+.44*(v+.45)**2
        if(u<-.32&&u>-.86&&v>-.83&&v<.95)power=0.09+2.5*((u+.32)/.54)**2+.16*(1.+v)
        if(u>.28&&u<.82&&v>-.72&&v<.92)power=.14+2.6*(.82-u)**2+.13*(1.+v)
        if(v>.50&&v<.88)power=.16+4.8*(.88-v)
        if(u>-.19&&u<.17&&v>-.42&&v<.52)power=.055+.88*(v+.42)
        if(v<-.58&&v>-.84)power=.15+(v+.84)*4.8
        if(u>-.74&&u<-.67&&v<.68)power=3.2
        if(u>.46&&u<.6&&v<.52)power=2.3
        if(u>.88||u<-.94)power=.012
        if(u>.075&&u<.135&&v>.21)power=3
      } else {
        if(Math.abs(u)>.35&&Math.abs(u)<.69)power=.22+.82*(v+1)
        if(v>-.7&&v<.08)power=.027
        // A graded reflector behind the case illuminates the movement.
        if(Math.abs(u)<.35 && Math.abs(v)<.38){
          power=.18+1.48*Math.max(0,(.37-u)*1.4)+.6*v
          if(u+v*.25<-.23)power=2.4
          if(u+v*.25>.19)power=.055
        }
        if(v<-.66)power=.42+1.6*(1.+v)
        if(v>.7)power=2.7
      }
      if(Math.abs(z)<.095)power=.022
      // Two soft cards at each side light the flank and crown, then the clasp. Both
      // fade into the map. Chamfers seen from the front mirror the dark gap between
      // them. The front card slants because upper lug chamfers seen from the back
      // mirror angles just ahead of the flank.
      const {smoothstep}=T.MathUtils
      const slant=z+.1*Math.max(0,y)
      const front=smoothstep(slant,-.02,.05)*(1-smoothstep(slant,.05,.12))
      const rear=smoothstep(-z,.12,.17)*(1-smoothstep(-z,.18,.21))
      const card=(front+rear)*(1-smoothstep(Math.max(y,-1.8*y),.5,.85))
      power=T.MathUtils.lerp(power,(1.2+.14*Math.sign(z))*(1+.6*y),card)
      if(Math.abs(z+.26)<.052)power=4.7
      if(Math.abs(v-.955)<.032)power=5.1
      const k=(i+j*W)*4
      data[k]=half(Math.max(.01,power)*(1-.04*x))
      data[k+1]=half(Math.max(.01,power))
      data[k+2]=half(Math.max(.01,power)*(1+.045*x))
      data[k+3]=half(1)
    }
  }
  const texture = new T.DataTexture(data,W,H,T.RGBAFormat,T.HalfFloatType)
  texture.mapping=T.EquirectangularReflectionMapping
  texture.needsUpdate=true
  return texture
}

export class StudioLight {
  key=new T.DirectionalLight()
  fill=new T.DirectionalLight()
  private target:T.WebGLRenderTarget
  private scene:T.Scene
  night=0
  private intensity=1
  private keyPower=1
  constructor(renderer:T.WebGLRenderer,scene:T.Scene){
    this.scene=scene
    const map=studioMap()
    const pmrem=new T.PMREMGenerator(renderer)
    this.target=pmrem.fromEquirectangular(map)
    pmrem.dispose()
    map.dispose()
    scene.environment=this.target.texture
    this.key.castShadow=true
    this.key.shadow.mapSize.set(2048,2048)
    Object.assign(this.key.shadow.camera,{
      left:-shadowBox.half,right:shadowBox.half,
      bottom:-shadowBox.half-shadowBox.drop,top:shadowBox.half-shadowBox.drop,
      near:shadowBox.near,far:shadowBox.far
    })
    this.key.shadow.camera.up.set(0,0,1)
    this.key.shadow.normalBias=.018
    this.key.shadow.bias=-.00009
    this.key.shadow.radius=2 // texels, the contact edge
    this.fill.position.set(35,-30,-28)
    scene.add(this.key,this.fill)
  }
  update(o:LightOptions,t:number){
    const [env,key,color,fill,darkness]=presets[o.environment]
    const a=o.angle*Math.PI/180
    this.key.position.set(Math.cos(a)*keyRise,Math.sin(a)*keyRise,keyFront)
    this.scene.environmentRotation.y=o.rotation*Math.PI/180
    this.intensity=T.MathUtils.lerp(this.intensity,env*o.intensity,t)
    this.keyPower=T.MathUtils.lerp(this.keyPower,key,t)
    this.night=T.MathUtils.lerp(this.night,darkness,t)
    this.key.intensity=this.keyPower
    this.key.color.setHex(color)
    this.fill.color.setHex(fill)
    this.fill.intensity=.42*this.keyPower
    this.scene.environmentIntensity=this.intensity
  }
  dispose(){
    this.key.shadow.dispose()
    this.target.dispose()
  }
}
