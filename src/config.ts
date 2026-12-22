export const weekdays = ['MON','TUE','WED','THU','FRI','SAT','SUN'] as const
export const movements = ['NH35','NH36','NH38'] as const
export const metals = ['Steel', 'Yellow gold', 'Rose gold'] as const
export const pigments = ['Blue', 'Green', 'Yellow', 'Vintage cream'] as const
export const sizes = [36,39,40,41] as const
export const cases = [...metals, 'Two-tone'] as const
export const bezels = ['Fluted','Smooth','Dive'] as const
export const finishes = ['Sunburst','Matte','Lacquer'] as const
export const hands = ['Dauphine','Baton','Sword','Mercedes'] as const
export const markers = ['Baton','Roman','Arabic'] as const
export const straps = ['Jubilee','Oyster','Leather'] as const
export const crystals = ['Flat','Double dome'] as const
export type Metal = typeof metals[number]
export type Pigment = typeof pigments[number]
export interface Config {
  movement: typeof movements[number]
  openHeart: boolean
  size: typeof sizes[number]
  caseMetal: typeof cases[number]
  bezel: typeof bezels[number]
  bezelMetal: Metal
  dial: string
  finish: typeof finishes[number]
  hands: typeof hands[number]
  handMetal: Metal
  secondColor: string
  indices: typeof markers[number]
  indexMetal: Metal
  handPigment: Pigment
  handGlow: Pigment
  indexPigment: Pigment
  indexGlow: Pigment
  lume: number
  crystal: typeof crystals[number]
  magnifier: boolean
  bracelet: typeof straps[number]
  outerMetal: Metal
  centerMetal: Metal
  leather: string
  branding: boolean
  brand: string
  secondary: string
  ink: string
  weekday:typeof weekdays[number]
  date: number
}
export const initial: Config = {
  movement:"NH35",openHeart:true,
  size:36, caseMetal:'Steel',bezel:'Fluted',bezelMetal:'Steel',
  dial:'#d6b476',finish:'Sunburst',hands:'Dauphine',handMetal:'Yellow gold',secondColor:'#ab7227',
  indices:'Baton',indexMetal:'Yellow gold',handPigment:'Vintage cream',handGlow:'Green',indexPigment:'Vintage cream',indexGlow:'Green',lume:1,
  crystal:'Flat',magnifier:false,bracelet:'Jubilee',outerMetal:'Steel',centerMetal:'Steel',leather:'#563025',
  branding:true,brand:'VELLUNE',secondary:'AUTOMATIC',ink:'#342919',date:18,weekday:"FRI"
}
