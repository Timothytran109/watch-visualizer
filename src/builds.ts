import { isArtwork } from './artwork.ts'
import { initial, insertMaterials, insertScales, crownPositions, chapterRings, caseShapes, secondHands, weekdays, movements, sizes, cases, bezels, metals, pigments, markers, hands, finishes, crystals, straps, presets, type Config } from './config.ts'

export type Part={name:string,price:string,url:string}
export interface Build {
  name:string
  config:Config
  parts:Part[]
  nh38DialDiameterMm?:number
}
export type Saved=Build & {id:string}
export const key='vellune:collection:1'
export const blankParts=():Part[]=>['Case','Movement','Dial','Hands','Crown','Stem','Crystal','Bezel','Bracelet','Additional parts','Shipping','Tax'].map(name=>({name,price:'',url:''}))
export const starter:Build={...presets[0],parts:blankParts()}
export const toFile=(b:Build)=>JSON.stringify({version:1,name:b.name,config:b.config,parts:b.parts,nh38DialDiameterMm:b.nh38DialDiameterMm},null,2)
const options={
  insertMaterial:insertMaterials,insertScale:insertScales,crownPosition:crownPositions,
  size:sizes,caseMetal:cases,bezel:bezels,bezelMetal:metals,finish:finishes,hands,indices:markers,
  handMetal:metals,indexMetal:metals,handPigment:pigments,handGlow:pigments,indexPigment:pigments,indexGlow:pigments,
  crystal:crystals,bracelet:straps,outerMetal:metals,centerMetal:metals,movement:movements,weekday:weekdays
}
const record=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v)
function valid(k:keyof Config,v:unknown):boolean{
  if(k in options)return (options[k as keyof typeof options] as readonly unknown[]).includes(v)
  if(k==='crownGuards')return typeof v==='boolean'
  if(k==='taper')return typeof v==='number'&&Number.isInteger(v)&&v>=0&&v<=6
  if(k==='date')return typeof v==='number'&&Number.isInteger(v)&&v>=1&&v<=31
  if(k==='lume')return typeof v==='number'&&v>=0&&v<=2
  if(typeof initial[k]==='boolean')return typeof v==='boolean'
  if(typeof v!=='string')return false
  if(k==='brand'||k==='secondary')return v.length<=24
  return /^#[a-f0-9]{6}$/i.test(v)
}
export const diameterError='Enter a dial diameter from 1 to 60 mm with up to two decimal places.'
export function validDiameter(mm:unknown):mm is number {
  return typeof mm==='number' && mm>=1 && mm<=60 && Math.round(mm*100)/100===mm
}

export function readBuild(value:unknown):Build {
  if(!record(value)||typeof value.name!=='string'||!value.name.trim()||value.name.length>48||
      !record(value.config)||!Array.isArray(value.parts)||value.parts.length!==blankParts().length)
    throw Error('Invalid build format.')
  const config={...initial}
  for(const k of Object.keys(config) as (keyof Config)[]){
    if(!valid(k,value.config[k]))throw Error('Invalid setting: '+k)
    Object.assign(config,{[k]:value.config[k]})
  }
  for(const k of ['insertMaterial','insertScale','insertColor','insertSecond','hourColor','minuteColor','crownPosition','crownGuards','taper'] as const){
    const setting=value.config[k]
    if(setting===undefined)continue
    if(!valid(k,setting))throw Error('Invalid setting: '+k)
    Object.assign(config,{[k]:setting})
  }
  const {caseShape,secondHand,gmtOffset,manualSecondary}=value.config
  if(manualSecondary!==undefined){
    if(typeof manualSecondary!=='string'||manualSecondary.length>24)throw Error('Invalid manual dial text.')
    config.manualSecondary=manualSecondary
  }
  if(value.config.chapterRing!==undefined){
    const selected=value.config.chapterRing
    const ring=chapterRings.find(item=>item===selected)
    if(!ring)throw Error('Invalid chapter ring.')
    config.chapterRing=ring
  }
  if(caseShape!==undefined){
    const shape=caseShapes.find(item=>item===caseShape)
    if(!shape)throw Error('Invalid case shape.')
    config.caseShape=shape
  }
  if(secondHand!==undefined){
    const style=secondHands.find(item=>item===secondHand)
    if(!style)throw Error('Invalid seconds hand.')
    config.secondHand=style
  }
  if(gmtOffset!==undefined){
    if(typeof gmtOffset!=='number'||!Number.isInteger(gmtOffset)||gmtOffset< -12||gmtOffset>14)throw Error('Invalid GMT offset.')
    config.gmtOffset=gmtOffset
  }
  const {artwork,artScale,artRotation}=value.config
  if(artwork!==undefined){
    if(!isArtwork(artwork))throw Error('Invalid dial artwork.')
    config.artwork=artwork
    if(artScale!==undefined){
      if(typeof artScale!=='number'||!Number.isFinite(artScale)||artScale<.1||artScale>2)throw Error('Invalid image scale.')
      config.artScale=artScale
    }
    if(artRotation!==undefined){
      if(typeof artRotation!=='number'||!Number.isFinite(artRotation)||Math.abs(artRotation)>180)throw Error('Invalid image rotation.')
      config.artRotation=artRotation
    }
  }
  const parts=value.parts.map((p,i)=>{
    if(!record(p)||p.name!==starter.parts[i].name||typeof p.price!=='string'||!validPrice(p.price)||
       typeof p.url!=='string'||p.url.length>2048||p.url&&!isLink(p.url)) throw Error('Check parts prices and URLs.')
    return {name:starter.parts[i].name,price:p.price,url:p.url}
  })
  const build:Build={name:value.name.trim(),config,parts}
  if('nh38DialDiameterMm' in value){
    if(!validDiameter(value.nh38DialDiameterMm)) throw Error(diameterError)
    build.nh38DialDiameterMm=value.nh38DialDiameterMm
  }
  return build
}
export const validPrice=(s:string)=>s===''||/^\d{1,7}(\.\d{0,2})?$/.test(s)
export const isLink=(s:string)=>{try{return ['http:','https:'].includes(new URL(s).protocol)}catch{return false}}
export const total=(parts:Part[])=>parts.reduce((sum,p)=>sum+Math.round(Number(p.price)*100),0)/100
export function parseFile(input:string){
  const data:unknown=JSON.parse(input)
  if(!record(data)||data.version!==1)throw Error('Unsupported build version.')
  return readBuild(data)
}
export function loadCollection():Saved[]{
  const items:unknown=JSON.parse(localStorage.getItem(key)??'[]')
  if(!Array.isArray(items))throw Error('Cannot read collection')
  return items.map(v=>{
    if(!record(v)||typeof v.id!=='string')throw Error('Missing build ID')
    return {...readBuild(v),id:v.id}
  })
}
export function download(blob:Blob,filename:string){
  const link=document.createElement('a')
  link.href=URL.createObjectURL(blob)
  link.download=filename
  link.click()
  setTimeout(()=>URL.revokeObjectURL(link.href),30000)
}
