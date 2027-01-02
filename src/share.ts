import { blankParts, readBuild, type Build } from './builds.ts'

// A valid design needs about 1,000 characters. The limits leave room for new settings.
export const shareLimit=4096
const jsonLimit=16384
const badLink='This share link is damaged or not supported. Ask for a new link.'

export async function encodeShare(build:Build):Promise<string>{
  const {artwork,artScale,artRotation,...settings}=build.config
  // The validator keeps known settings only, so nothing else can reach a public link.
  const {config}=readBuild({name:build.name,config:settings,parts:blankParts()})
  const json=JSON.stringify({v:1,name:build.name,config})
  const packed=new Blob([json]).stream().pipeThrough(new CompressionStream('deflate-raw'))
  const bytes=new Uint8Array(await new Response(packed).arrayBuffer())
  return btoa(String.fromCharCode(...bytes)).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'')
}

// Read piece by piece, so a small code cannot expand without limit.
async function inflate(bytes:Uint8Array<ArrayBuffer>):Promise<string>{
  const stream=new DecompressionStream('deflate-raw')
  const writer=stream.writable.getWriter()
  // The reader reports the same failures. Handle the writer promises so none is left unhandled.
  writer.write(bytes).catch(()=>{})
  writer.close().catch(()=>{})
  const reader=stream.readable.getReader()
  const decoder=new TextDecoder('utf-8',{fatal:true})
  let size=0,text=''
  try{
    while(true){
      const {done,value}=await reader.read()
      if(done)return text+decoder.decode()
      size+=value.byteLength
      if(size>jsonLimit)throw Error('Too large.')
      text+=decoder.decode(value,{stream:true})
    }
  }catch(error){
    reader.cancel().catch(()=>{})
    throw error
  }
}

export async function decodeShare(code:string):Promise<Build>{
  try{
    if(code.length>shareLimit||!/^[A-Za-z0-9_-]+$/.test(code))throw Error('Invalid code.')
    const binary=atob(code.replaceAll('-','+').replaceAll('_','/'))
    const data=JSON.parse(await inflate(Uint8Array.from(binary,c=>c.charCodeAt(0))))
    if(data.v!==1)throw Error('Unsupported version.')
    const {artwork,artScale,artRotation,...config}=data.config
    return readBuild({name:data.name,config,parts:blankParts()})
  }catch{
    throw Error(badLink)
  }
}

export function shareCode(hash:string):string|null{
  return hash.startsWith('#d=')?hash.slice(3):null
}

export function shareUrl(code:string,base:string):string{
  const url=new URL(base)
  url.search=''
  url.hash='d='+code
  return url.href
}
