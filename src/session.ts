// Studio options and their defaults. The interface loads before the 3D code,
// so this file and everything it imports must stay free of Three.js.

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

const backdrops:Record<Environment,string>={
  Studio:'#e9e8e4',
  Daylight:'#e0e6eb',
  Overcast:'#d2d6d8',
  'Warm indoor':'#d6c5b0',
  'Golden hour':'#cfad8a',
  'Dark studio':'#25292f',
  Darkness:'#050709'
}
export const backdrop=(e:Environment)=>backdrops[e]

export const views = ['Perspective','Front','Side','Back','Macro','Bracelet'] as const
export type View = typeof views[number]

export const qualities=['Performance','Balanced','Ultra'] as const
export type Quality=typeof qualities[number]
export interface Session {
  light: LightOptions
  view: View
  auto:boolean
  explode:number
  time:string
  live:boolean
  quality:Quality
}
export const newSession:Session={light:defaultLight,view:'Perspective',auto:false,explode:0,time:'10:10',live:true,quality:'Balanced'}
