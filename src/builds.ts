import { initial, weekdays, movements, sizes, cases, bezels, metals, pigments, markers, hands, finishes, crystals, straps, presets, type Config } from './config.ts'

export type Part={name:string,price:string,url:string}
export interface Build {
  name:string
  config:Config
  parts:Part[]
}
export type Saved=Build & {id:string}
export const key='vellune:collection:1'
export const blankParts=():Part[]=>['Case','Movement','Dial','Hands','Crown','Stem','Crystal','Bezel','Bracelet','Additional parts','Shipping','Tax'].map(name=>({name,price:'',url:''}))
export const starter:Build={...presets[0],parts:blankParts()}
export const toFile=(b:Build)=>JSON.stringify({version:1,name:b.name,config:b.config,parts:b.parts},null,2)
const options={
  size:sizes,caseMetal:cases,bezel:bezels,bezelMetal:metals,finish:finishes,hands,indices:markers,
  handMetal:metals,indexMetal:metals,handPigment:pigments,handGlow:pigments,indexPigment:pigments,indexGlow:pigments,
  crystal:crystals,bracelet:straps,outerMetal:metals,centerMetal:metals,movement:movements,weekday:weekdays
}
const record=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v)
function valid(k:keyof Config,v:unknown):boolean{
  if(k in options)return (options[k as keyof typeof options] as readonly unknown[]).includes(v)
  if(k==='date')return typeof v==='number'&&Number.isInteger(v)&&v>=1&&v<=31
  if(k==='lume')return typeof v==='number'&&v>=0&&v<=2
  if(typeof initial[k]==='boolean')return typeof v==='boolean'
  if(typeof v!=='string')return false
  if(k==='brand'||k==='secondary')return v.length<=24
  return /^#[a-f0-9]{6}$/i.test(v)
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
  const parts=value.parts.map((p,i)=>{
    if(!record(p)||p.name!==starter.parts[i].name||typeof p.price!=='string'||!validPrice(p.price)||
       typeof p.url!=='string'||p.url.length>2048||p.url&&!isLink(p.url)) throw Error('Check parts prices and URLs.')
    return {name:starter.parts[i].name,price:p.price,url:p.url}
  })
  return {name:value.name.trim(),config,parts}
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
