import { parseFile, toFile, type Build } from './builds.ts'

export const draftKey='vellune:draft:1'

// Reading the localStorage global can throw when the browser blocks site data, so each try covers it.
export function loadDraft(storage?:Storage):Build|null{
  try{
    const text=(storage??localStorage).getItem(draftKey)
    return text===null?null:parseFile(text)
  }catch{return null}
}

export function saveDraft(build:Build,storage?:Storage):boolean{
  try{
    (storage??localStorage).setItem(draftKey,toFile(build))
    return true
  }catch{return false}
}

export function clearDraft(storage?:Storage):void{
  try{(storage??localStorage).removeItem(draftKey)}catch{/* Nothing is stored when storage is blocked. */}
}
