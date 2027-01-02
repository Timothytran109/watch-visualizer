import { useEffect, useRef, useState } from 'react'
import { Check, Copy, Share2 } from 'lucide-react'
import { type Build } from '../builds'
import { encodeShare, shareUrl } from '../share'

export function ShareDialog({build}:{build:Build}){
  const input=useRef<HTMLInputElement>(null)
  const [url,setUrl]=useState('')
  const [copied,setCopied]=useState(false)
  const [status,setStatus]=useState('')
  const [error,setError]=useState('')
  useEffect(()=>{
    let current=true
    setUrl('')
    setCopied(false)
    setStatus('Making the link')
    setError('')
    encodeShare(build).then(
      code=>{if(current){setUrl(shareUrl(code,location.href));setStatus('The link is ready to copy.')}},
      ()=>{if(!current)return;setStatus('');setError('This browser cannot make a share link. Use Export JSON in Build summary instead.')}
    )
    return ()=>{current=false}
  },[build])
  const copy=async()=>{
    setError('')
    try{
      await navigator.clipboard.writeText(url)
      setCopied(true)
      setStatus('Link copied to the clipboard.')
    }catch{
      setCopied(false)
      setStatus('')
      input.current?.focus()
      input.current?.select()
      setError('The browser did not allow copying. The link is selected, so copy it manually.')
    }
  }
  const share=async()=>{
    setError('')
    try{await navigator.share({title:build.name,url})}
    catch(err){
      if(!(err instanceof DOMException&&err.name==='AbortError'))setError('Sharing did not work. Copy the link instead.')
    }
  }
  return <>
    <label className="textField">Share link
      <input ref={input} readOnly value={url} placeholder={error?'':'Making the link'}
        onFocus={e=>e.currentTarget.select()} onClick={e=>e.currentTarget.select()}/>
    </label>
    {error&&<p role="alert">{error}</p>}
    <p className="note">Anyone with the link can open a copy of this design. Prices, product links and the recorded dial diameter are left out.</p>
    {build.config.artwork&&<p className="note">Your uploaded dial image is also left out. To include it, use Export JSON in Build summary and send the file.</p>}
    <button type="button" className="primary wide" disabled={!url} onClick={copy}>{copied?<Check/>:<Copy/>}{copied?'Link copied':'Copy link'}</button>
    {typeof navigator.share==='function'&&<button type="button" className="outline wide" disabled={!url} onClick={share}><Share2/>Share…</button>}
    <p className="note" role="status">{status}</p>
  </>
}
