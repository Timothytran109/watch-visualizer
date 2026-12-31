// Normalize local raster images to bounded PNGs. Never load remote URLs.
const images=new Map<string,HTMLImageElement>()
export const getArtwork=(url:string)=>images.get(url)
export function isArtwork(value:unknown):value is string{
  return typeof value==='string' && value.length<=1500000 &&
    /^data:image\/png;base64,iVBORw0KGgo[A-Za-z0-9+/]*={0,2}$/.test(value)
}
export async function loadArtwork(url:string){
  if(images.has(url))return
  if(!isArtwork(url))throw Error('Invalid dial artwork.')
  const header=atob(url.slice(22,54))
  const bytes=Uint8Array.from(header,c=>c.charCodeAt(0))
  const view=new DataView(bytes.buffer)
  if(view.getUint32(16)>1024||view.getUint32(20)>1024)throw Error('Artwork is too large.')
  const image=new Image()
  image.src=url
  await image.decode()
  if(images.size>=4)images.delete(images.keys().next().value!)
  images.set(url,image)
}

export async function prepareArtwork(file:File){
  if(!['image/png','image/jpeg','image/webp'].includes(file.type)||file.size>10000000)
    throw Error('Choose a PNG, JPEG or WebP up to 10 MB.')
  const bitmap=await createImageBitmap(file)
  try{
    const canvas=document.createElement('canvas')
    const scale=Math.min(1,1024/Math.max(bitmap.width,bitmap.height))
    canvas.width=Math.max(1,Math.round(bitmap.width*scale))
    canvas.height=Math.max(1,Math.round(bitmap.height*scale))
    const ctx=canvas.getContext('2d')!
    let url:string
    do{
      ctx.drawImage(bitmap,0,0,canvas.width,canvas.height)
      url=canvas.toDataURL('image/png')
      if(url.length<=1500000)break
      canvas.width=Math.max(1,Math.floor(canvas.width*.8))
      canvas.height=Math.max(1,Math.floor(canvas.height*.8))
    }while(true)
    await loadArtwork(url)
    return url
  }finally{bitmap.close()}
}
