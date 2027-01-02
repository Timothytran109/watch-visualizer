import { loadArtwork } from '../artwork'
import { FitGuide, NH38Reference } from './FitGuide'
import { useRef, useState, useEffect, type ReactNode } from 'react'
import { Copy, Pencil, Trash2, Upload, Download, X, ExternalLink, ArrowRight } from 'lucide-react'
import { type Saved, type Build, diameterError, download, parseFile, toFile, total, isLink, validPrice } from '../builds'
import { hasDate, colorName, insertColors } from '../config'
import { dimensions } from '../watch/shared'
import { Tool, Swatch } from './controls'
import { ShareDialog } from './ShareDialog'

export function Modal({title,close,children}:{title:string,close:()=>void,children:ReactNode}){
  const ref=useRef<HTMLDialogElement>(null)
  useEffect(()=>{
    const opener=document.activeElement
    ref.current?.showModal()
    return ()=>{if(opener instanceof HTMLElement)opener.focus({preventScroll:true})}
  },[])
  return <dialog ref={ref} aria-label={title} onCancel={e=>{
    e.currentTarget.querySelector<HTMLInputElement>('input:focus')?.blur()
    close()
  }} onClick={e=>{if(e.target===ref.current)close()}}>
    <div className="modalBody"><div className="modalTop"><h2>{title}</h2><Tool label="Close" action={close}><X/></Tool></div>{children}</div>
  </dialog>
}
const insertName=(hex:string)=>Object.keys(insertColors).find(k=>insertColors[k]===hex)??hex.toUpperCase()
export type Dialog='Share design'|'Wrist fit estimate'|'Save build'|'My builds'|'Build summary'|'Parts list'|'Reset design'
interface Props {
  dialog:Dialog
  open:(d:Dialog|null)=>void
  build:Build
  replace:(b:Build)=>void
  collection:Saved[]
  store:(items:Saved[])=>boolean
  reset:()=>void
}
export function Dialogs({dialog,open,build,replace,collection,store,reset}:Props){
  const [edit,setEdit]=useState<Saved>()
  const [remove,setRemove]=useState('')
  const [error,setError]=useState('')
  const [parts,setParts]=useState(build.parts)
  const close=()=>open(null)
  const c=build.config,d=dimensions(c)
  const summary=[
    ['Case',c.size+' mm · '+(c.caseShape??'Classic')+' · '+c.caseMetal],['Bezel',c.bezel+' · '+c.bezelMetal],
    ...(c.bezel==='Dive'?[
      ['Insert color',insertName(c.insertColor??'#12141a')+(c.insertSecond?' / '+insertName(c.insertSecond):'')],
      ['Insert',(c.insertMaterial??'Ceramic')+' · '+(c.insertScale??'Elapsed')]
    ]:[]),
    ['Crown',(c.crownPosition??3)+" o'clock"+(c.crownGuards?' · Guards':'')],
    ['Chapter ring',c.chapterRing??'Original'],
    ['Dial',colorName(c)+' · '+c.finish],['Hands',c.hands+' · '+c.handMetal],['Seconds hand',(c.secondHand??'Classic')+' · '+c.secondColor.toUpperCase()],
    ...(c.hourColor||c.minuteColor?[['Hand enamel',[
      c.hourColor&&'Hour '+c.hourColor.toUpperCase(),c.minuteColor&&'Minute '+c.minuteColor.toUpperCase()
    ].filter(Boolean).join(' · ')]]:[]),
    ['Indices',c.indices+' · '+c.indexMetal],['Bracelet',c.bracelet+(['Leather','Rubber','NATO'].includes(c.bracelet)?'':' · '+c.outerMetal+(c.bracelet==='Mesh'?'':' / '+c.centerMetal))],
    ['Taper',c.taper===undefined?'Original':c.taper+' mm'],
    ['Crystal',c.crystal+' sapphire'+(c.magnifier&&hasDate(c)?' · lens':'')],
    ['Movement',c.movement+' · '+(c.movement==='NH34'?'Date · GMT '+(c.gmtOffset??0)+' h':!hasDate(c)?(c.movement==='NH38'&&c.openHeart?'Open heart':'No date'):c.movement==='NH36'?'Day and date':'Date')],
    ['Lume (hands / indices)',c.handGlow+' / '+c.indexGlow],
    ['Modeled lug width',d.lugWidth+' mm'],['Modeled lug to lug',d.lugY*2+' mm']
  ]
  const exportFile=()=>download(new Blob([toFile(build)],{type:'application/json'}),'vellune-'+build.name.replace(/[^a-z0-9_-]/gi,'_')+'.json')
  const fail=()=>setError('Cannot save in this browser. Export JSON to keep a copy.')
  const fileControls=<div className="actions">
    <button className="outline" onClick={exportFile}><Download/>Export JSON</button>
    <label className="outline file"><Upload/>Import JSON<input type="file" accept=".json" onChange={async e=>{
      const file=e.target.files?.[0]
      if(!file)return
      e.target.value=''
      try{
        if(file.size>1700000)throw Error('File too large.')
        const imported=parseFile(await file.text())
        if(imported.config.artwork)await loadArtwork(imported.config.artwork)
        replace(imported)
        close()
      }catch(err){
        setError(err instanceof Error && err.message===diameterError
          ? 'Invalid build. '+diameterError : 'Invalid Vellune build. Select a version 1 JSON file.')
      }
    }}/></label>
  </div>
  return <Modal title={edit?'Rename build':dialog} close={close}>
    {(dialog==='Save build'||edit)?<form onSubmit={e=>{
      e.preventDefault()
      const name=String(new FormData(e.currentTarget).get('name')).trim()
      if(!name)return setError('Enter a name.')
      const items=edit?collection.map(s=>s.id===edit.id?{...s,name}:s):[{...build,id:crypto.randomUUID(),name},...collection]
      if(!store(items))return fail()
      if(!edit)replace({...build,name})
      if(edit)setEdit(undefined)
      else close()
    }}>
      <label className="textField">Build name<input autoFocus name="name" required defaultValue={edit?.name??build.name} maxLength={48}/></label>
      <p className="note">Saved on this browser. Export JSON for a portable copy.</p>
      <button className="primary wide">{edit?'Rename':'Save to my builds'}</button>
    </form>:dialog==='Share design'?<ShareDialog build={build}/>:dialog==='My builds'?<>
      {!collection.length&&<p className="note">Your collection is empty. Save the current design or import a build.</p>}
      {collection.map(b=><div key={b.id} className="saved">
        <button className="load" onClick={()=>{const {id,...design}=b;replace(design);close()}}>
          <Swatch hex={b.config.dial}/><span>{b.name}<small>{b.config.size} mm · {b.config.movement} · {b.config.bracelet}</small></span>
        </button>
        {remove===b.id?<><button onClick={()=>store(collection.filter(s=>s.id!==b.id))||fail()}>Delete</button><button onClick={()=>setRemove('')}>Cancel</button></>:<>
        <Tool label="Rename" action={()=>setEdit(b)}><Pencil/></Tool>
        <Tool label="Duplicate" action={()=>store([{...b,id:crypto.randomUUID(),name:b.name.slice(0,41)+' copy'},...collection])||fail()}><Copy/></Tool>
        <Tool label="Delete build" action={()=>setRemove(b.id)}><Trash2/></Tool></>}
      </div>)}
      <button className="primary wide" onClick={()=>open('Save build')}>Save current design</button>{fileControls}
    </>:dialog==='Reset design'?<>
      <p>Restore the original Champagne Classic configuration? Your saved builds will stay in this browser.</p>
      <button className="primary wide" onClick={()=>{reset();close()}}>Restore defaults</button>
    </>:dialog==='Wrist fit estimate'?<FitGuide c={c} apply={size=>{replace({...build,config:{...c,size}});close()}}/>:dialog==='Build summary'?<>
      {summary.map(([key,val])=><div className="summary" key={key}><span>{key}</span><strong>{val}</strong></div>)}
      {c.movement==='NH38'&&<NH38Reference c={c} diameter={build.nh38DialDiameterMm}
        onChange={nh38DialDiameterMm=>replace({...build,nh38DialDiameterMm})}/>}
      <button className="outline wide" onClick={()=>open('Wrist fit estimate')}>Compare wrist fit</button>
      <p className="note">Design preview only. Verify dial, movement spacer, stem, hands, crystal and case fit with your suppliers before ordering.</p>
      <button className="primary wide" onClick={()=>open('Parts list')}>Parts list & costs <ArrowRight/></button>{fileControls}
    </>:<form onSubmit={e=>{
      e.preventDefault()
      if(parts.some(p=>!validPrice(p.price)||p.url&&!isLink(p.url)))return setError('Use a valid price and an http or https URL.')
      replace({...build,parts})
      open('Build summary')
    }}>
      <p className="note">Enter your own USD prices and product URLs. Blank rows are excluded. Save the build to keep the list.</p>
      {parts.map((p,i)=><div className="partRow" key={p.name}><span>{p.name}</span>
        <input aria-label={p.name+' price'} placeholder="$" inputMode="decimal" value={p.price} onChange={e=>{const price=e.target.value;if(validPrice(price))setParts(parts.map(q=>p===q?{...q,price}:q))}}/>
        {i<10&&<input aria-label={p.name+' link'} type="url" value={p.url} maxLength={2048} placeholder="Product URL" onChange={e=>setParts(parts.map(q=>p===q?{...q,url:e.target.value}:q))}/>}
        {isLink(p.url)&&<a href={p.url} target="_blank" rel="noreferrer" aria-label={'Open '+p.name}><ExternalLink size={14}/></a>}
      </div>)}
      <div className="summary"><b>Estimated total</b><b>${total(parts).toFixed(2)}</b></div>
      <button className="primary wide">Apply to build</button>
    </form>}
    {error&&<p role="alert">{error}</p>}
  </Modal>
}
