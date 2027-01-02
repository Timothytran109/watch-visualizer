export const weekdays = ['MON','TUE','WED','THU','FRI','SAT','SUN'] as const
export const movements = ['NH35','NH36','NH38','NH34','Manual'] as const
export const chapterRings = ['Original','Black','Silver','Blue'] as const
export const secondHands = ['Classic','Rocket'] as const
export const caseShapes = ['Classic','Cushion','Octagonal','Diver','Vintage','Integrated'] as const
export function hasDate(c:Config){
  return c.movement!=='NH38' && c.movement!=='Manual'
}
export function gmtAngle(seconds:number,offset=0){
  return -2*Math.PI*(seconds/3600+offset)/24
}
export function dialLabel(c:Config){
  if(c.movement!=='Manual')return c.secondary
  return c.manualSecondary ?? (c.secondary.trim().toUpperCase()==='AUTOMATIC' ? 'HAND-WOUND' : c.secondary)
}
export const metals = ['Steel', 'Yellow gold', 'Rose gold'] as const
export const pigments = ['Blue', 'Green', 'Yellow', 'Vintage cream'] as const
export const sizes = [36,39,40,41] as const
export const cases = [...metals, 'Two-tone'] as const
export const bezels = ['Fluted','Smooth','Dive'] as const
export const finishes = ['Sunburst','Matte','Lacquer','Linen','Guilloché','Stardust','Frost','Stone','Meteorite','Mother of pearl','Enamel','Skeleton','Aventurine','Waffle'] as const
export const hands = ['Dauphine','Baton','Sword','Mercedes','Leaf','Pencil','Snowflake','Cathedral','Syringe','Skeleton'] as const
export const markers = ['Baton','Roman','Arabic'] as const
export const straps = ['Jubilee','Oyster','Leather','Rubber','NATO','Mesh','Beads of rice'] as const
export const crystals = ['Flat','Double dome'] as const
export type Metal = typeof metals[number]
export type Pigment = typeof pigments[number]
export const insertMaterials=['Ceramic','Aluminum','Sapphire'] as const
export const insertScales=['Elapsed','Countdown','GMT'] as const
export const crownPositions=[3,4,9] as const
export const insertColors:Record<string,string>={
  Black:'#12141a',Navy:'#102c60',Blue:'#1254a0',Teal:'#006367',Green:'#08543d',
  Burgundy:'#711528',Red:'#ae1822',Orange:'#ed681e',Brown:'#593627',White:'#eeeae0'
}
export interface Config {
  insertColor?:string
  insertSecond?:string
  insertMaterial?:typeof insertMaterials[number]
  insertScale?:typeof insertScales[number]
  hourColor?:string
  minuteColor?:string
  crownPosition?:typeof crownPositions[number]
  crownGuards?:boolean
  taper?:number
  chapterRing?:typeof chapterRings[number]
  secondHand?:typeof secondHands[number]
  caseShape?:typeof caseShapes[number]
  gmtOffset?:number
  manualSecondary?:string
  artwork?:string
  artScale?:number
  artRotation?:number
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

export const dials:Record<string,string> = {
  Champagne:initial.dial, Silver:'#bfc3ca', White:'#f7f6f2', Black:'#191b20', Navy:'#123965',
  Turquoise:'#3ebbb4','Ice blue':'#88c4da', Forest:'#14533c', Burgundy:'#792b3d', Cream:'#e4d8b7',
  'Deep teal':'#075b61', Copper:'#ce8053', 'Royal purple':'#553279', Salmon:'#ebae96', Slate:'#4c5663'
}
export const leathers = {
  Onyx:'#181719', Espresso:initial.leather, Cognac:'#a4592c', Oxblood:'#5b2028', Indigo:'#202c47'
}
export const colorName=(c:Config)=>Object.keys(dials).find(k=>dials[k]===c.dial)??'Custom'
export function inkFor(hex:string){
  const [r,g,b]=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16))
  return r*.299+g*.587+b*.114<125?'#f7f1e5':initial.ink
}
const silver={indexMetal:'Steel',handMetal:'Steel',secondColor:'#666e7b'} as const
function preset(name:string,props:Partial<Config>){
  return {name,config:{...initial,ink:inkFor(props.dial??initial.dial),...props}}
}
export const presets = [
  preset('Champagne Classic',{}),
  preset('Glacier Blue',{...silver,size:39,dial:dials['Ice blue'],bezel:'Smooth',bracelet:'Oyster',hands:'Baton',handGlow:'Blue',indexGlow:'Blue'}),
  preset('Emerald Open Heart',{movement:'NH38',size:40,dial:dials.Forest,bezelMetal:'Yellow gold',caseMetal:'Two-tone',centerMetal:'Yellow gold',hands:'Sword'}),
  preset('Midnight Gold',{size:39,dial:dials.Black,finish:'Lacquer',caseMetal:'Yellow gold',bezelMetal:'Yellow gold',indices:'Roman',bracelet:'Leather',leather:'#181719'}),
  preset('Heritage Cream',{movement:'NH38',openHeart:false,caseMetal:'Rose gold',bezel:'Smooth',bezelMetal:'Rose gold',indexMetal:'Rose gold',handMetal:'Rose gold',indices:'Arabic',dial:dials.Cream,finish:'Matte',bracelet:'Leather'}),
  preset('Atlantic Sport',{...silver,movement:'NH36',size:41,dial:dials.Navy,bezel:'Dive',hands:'Mercedes',bracelet:'Oyster',secondColor:'#cd4f2e'}),
  preset('Sterling Silver',{...silver,bezel:'Smooth',hands:'Baton',bracelet:'Oyster',dial:dials.Silver,finish:'Matte',movement:'NH38',openHeart:false}),
  preset('Teal Reserve',{
    ...silver,movement:'NH38',openHeart:true,size:39,dial:dials['Deep teal'],hands:'Sword',
    bezel:'Smooth',bracelet:'Oyster',handPigment:'Blue',indexPigment:'Blue',handGlow:'Blue',indexGlow:'Blue'
  }),
  preset('Copper Atelier',{
    movement:'NH38',openHeart:false,size:36,dial:dials.Copper,indices:'Roman',crystal:'Double dome',
    bezel:'Smooth',bracelet:'Leather',leather:leathers.Espresso,handMetal:'Steel',secondColor:'#243348'
  }),
  preset('Amethyst Night',{
    movement:'NH38',openHeart:true,size:36,dial:dials['Royal purple'],finish:'Lacquer',hands:'Baton',
    handMetal:'Rose gold',indexMetal:'Rose gold',bezelMetal:'Rose gold',centerMetal:'Rose gold',
    secondColor:'#df9778',handGlow:'Blue',indexGlow:'Vintage cream'
  }),
  preset('Celestial Blue',{...silver,movement:'NH38',size:39,dial:'#10244c',finish:'Stardust',chapterRing:'Blue',bezel:'Smooth',secondColor:'#f0bd61'}),
  preset('Glacier White',{...silver,movement:'NH38',size:36,dial:dials.White,finish:'Frost',chapterRing:'Silver',bezel:'Smooth',secondColor:'#164698',bracelet:'Oyster'}),
  preset('Mineral Coast',{...silver,movement:'NH38',size:40,dial:dials.Turquoise,finish:'Stone',chapterRing:'Black',bezel:'Smooth',secondColor:'#252527',bracelet:'Leather',leather:leathers.Onyx})
]
function pick<T>(items:readonly T[]):T {return items[Math.floor(Math.random()*items.length)]}
export function randomDesign(current:Config):Config{
  const metal=pick(metals),dial=pick(Object.values(dials))
  return {...current,size:pick(sizes),caseShape:pick(caseShapes),caseMetal:metal,bezel:pick(bezels),bezelMetal:metal,
    hands:pick(hands),indices:pick(markers),indexMetal:pick(metals),handMetal:pick(metals),
    dial,ink:inkFor(dial),finish:pick(finishes),bracelet:pick(straps),outerMetal:metal,centerMetal:pick(metals)}
}
