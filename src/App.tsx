import { loadArtwork } from './artwork'
import { useEffect, useRef, useState } from 'react'
import { Bookmark, Share2, Grid2X2, Redo2, Undo2, ChevronDown, Check, Sun, Moon, Camera, Maximize, Minimize, Box, Rotate3D, Layers, Minus, Plus, Clock3, Scan, PanelRightClose, PanelRightOpen, X } from 'lucide-react'
import { presets, randomDesign, type Config } from './config'
import { starter, key, loadCollection, type Saved, type Build, download, blankParts } from './builds'
import { draftKey, loadDraft, saveDraft } from './draft'
import { decodeShare, shareCode } from './share'
import type { Studio } from './scene/studio'
import type { Framing } from './scene/camera'
import { newSession, qualities, backdrop, environments, views, type Session, type Environment, type LightOptions, type View } from './session'
import { Inspector } from './ui/Inspector'
import { Tool, Choice, Color, Slider, Swatch, Toggle } from './ui/controls'
import { Dialogs, type Dialog } from './ui/Dialogs'

type Menu='presets'|'lighting'|'camera'|'time'|'explosion'
function LocalTime(){
  const [now,setNow]=useState(()=>new Date())
  useEffect(()=>{
    const id=setInterval(()=>setNow(new Date()),1000)
    return ()=>clearInterval(id)
  },[])
  return <div className="label">Local time <time>{now.toLocaleTimeString()}</time></div>
}

// A second graphics loss this soon after the first points to a device problem, so stop restarting.
const lossWindow=30000
interface Problem {text:string,retry:()=>void}
interface History {
  past:Build[]
  current:Build
  future:Build[]
  draft:Build|null // what autosave keeps. An opened link joins it only when edited.
  design:number // changes with every step except a setting change
}

export function App(){
  const [history,setHistory]=useState<History>(()=>{
    const draft=loadDraft()
    return {past:[],current:draft??starter,future:[],draft,design:0}
  })
  const {current:build,past,future,draft}=history
  const c=build.config
  const [session,setSession]=useState<Session>(newSession)
  const [zoom,setZoom]=useState(1)
  const [full,setFull]=useState(false)
  const [collapse,setCollapse]=useState(false)
  const [menu,setMenu]=useState<Menu|null>(null)
  const [dialog,setDialog]=useState<Dialog|null>(null)
  const [collection,setCollection]=useState<Saved[]>([])
  const [problem,setProblem]=useState<Problem|null>(null)
  const [notice,setNotice]=useState('')
  const [blocked,setBlocked]=useState(false)
  const canvas=useRef<HTMLCanvasElement>(null)
  const studio=useRef<Studio|null>(null)
  // Each attempt gets a new canvas, because a lost context cannot be reused.
  const [attempt,setAttempt]=useState(0)
  const [started,setStarted]=useState(0)
  const [ready,setReady]=useState(false)
  const lastLoss=useRef(-Infinity)
  const camera=useRef<Framing|null>(null)
  const latest=useRef({session,build,draft,dialog})
  latest.current={session,build,draft,dialog}
  // Designs opened from links, with their codes.
  const shares=useRef(new WeakMap<Build,string>())
  const saved=useRef(draft)
  const warned=useRef(false)
  const beforeNight=useRef<Environment>('Studio')
  const {light,view,auto,explode,quality,live}=session
  const night=light.environment==='Darkness'
  const bg=light.background||backdrop(light.environment)
  const dark=parseInt(bg.slice(1,3),16)*.3+parseInt(bg.slice(3,5),16)*.6+parseInt(bg.slice(5),16)*.1<120
  const update=(val:Partial<Session>)=>setSession(prev=>({...prev,...val}))
  const lighting=(val:Partial<LightOptions>)=>update({light:{...light,...val}})
  const changeEnv=(environment:Environment)=>{
    if(!night)beforeNight.current=light.environment
    lighting({environment,background:''})
  }
  const toggleNight=()=>changeEnv(night?beforeNight.current:'Darkness')
  const open=(m:Menu)=>setMenu(m===menu?null:m)
  const edit=(h:History,current:Build):History=>({...h,past:[...h.past.slice(-49),h.current],current,future:[],draft:current})
  const replace=(current:Build)=>setHistory(h=>({...edit(h,current),design:h.design+1}))
  // A dial image can arrive late, so this changes the design on screen and not the one at the click.
  const patch=(v:Partial<Config>)=>setHistory(h=>(Object.keys(v) as (keyof Config)[]).every(k=>h.current.config[k]===v[k])?h:
    edit(h,{...h.current,config:{...h.current.config,...v}}))
  const undo=()=>setHistory(h=>{
    const current=h.past.at(-1)
    if(!current)return h
    const draft=shares.current.has(current)&&h.draft!==h.current?h.draft:current
    return {past:h.past.slice(0,-1),current,future:[h.current,...h.future],draft,design:h.design+1}
  })
  const redo=()=>setHistory(h=>{
    const [current,...future]=h.future
    if(!current)return h
    // The untouched default is not earlier work, so an opened link may replace it.
    const draft=shares.current.has(current)&&h.draft!==starter?h.draft:current
    return {past:[...h.past,h.current],current,future,draft,design:h.design+1}
  })
  const store=(items:Saved[])=>{
    if(blocked)return false
    try{localStorage.setItem(key,JSON.stringify(items));setCollection(items);setNotice('Collection updated');return true}
    catch{return false}
  }
  function go(v:View){
    studio.current?.rig.go(v)
    update({view:v,auto:false})
    setMenu(null)
  }
  function fullscreen(){
    if(document.fullscreenElement)void document.exitFullscreen()
    else if(!full)document.documentElement.requestFullscreen?.().catch(()=>{})
    setFull(!full)
  }
  function autosave(){
    const {draft,dialog}=latest.current
    if(!draft||draft===saved.current)return
    if(saveDraft(draft))saved.current=draft
    else if(!warned.current&&!dialog){warned.current=true;setNotice('Autosave is off. Use Export JSON to keep a copy.')}
  }
  async function photo(){
    try{
      if(!studio.current)return
      setNotice('Rendering image…')
      download(await studio.current.snapshot(bg),'vellune-'+c.movement+'.png')
      setNotice('PNG exported')
    }catch{setNotice('Image export failed')}
  }
  useEffect(()=>{
    try{setCollection(loadCollection())}catch{setBlocked(true);setNotice('Local storage unavailable. Use JSON export.')}
  },[])
  useEffect(()=>{
    let active=true
    const restart=()=>setAttempt(n=>n+1)
    const stop=(problem:Problem)=>{setMenu(null);setProblem(problem)}
    setReady(false)
    setProblem(null)
    import('./scene/studio').then(({Studio})=>{
      if(!active)return
      try{
        // The opening camera move reports zoom too. Only input from the visitor stops auto rotate.
        let opening=true
        const next=new Studio(canvas.current!,value=>{setZoom(value);if(!opening)setSession(s=>s.auto?{...s,auto:false}:s)},{
          ready:()=>{if(active)setReady(true)},
          lost:()=>{
            if(!active)return
            const now=performance.now(),again=now-lastLoss.current<lossWindow
            lastLoss.current=now
            if(again)stop({text:'The 3D view stopped. Close other heavy tabs, then try again. Your design is safe.',retry:restart})
            else restart()
          }
        })
        studio.current=next
        // Apply the time before the first frame, or the hands would show midnight.
        next.settings(latest.current.session)
        if(camera.current)next.rig.restore(camera.current)
        else next.rig.go(latest.current.session.view)
        opening=false
        setStarted(n=>n+1)
      }catch{stop({text:'WebGL 2 is unavailable. Enable hardware acceleration or use a WebGL 2 browser.',retry:restart})}
    },()=>{
      // Browsers can remember a failed module, so only a reload fetches it again.
      if(active)stop({text:'The 3D view could not load. Check your connection, then try again.',retry:()=>{
        const code=shares.current.get(latest.current.build)
        if(code)window.history.replaceState(window.history.state,'','#d='+code)
        location.reload()
      }})
    })
    return ()=>{
      active=false
      if(studio.current)camera.current=studio.current.rig.current()
      studio.current?.dispose()
      studio.current=null
    }
  },[attempt])
  useEffect(()=>{
    const id=setTimeout(autosave,400)
    return ()=>clearTimeout(id)
  },[draft,dialog])
  useEffect(()=>{
    // Another tab saved a newer design. Keep it until the next edit here.
    const changed=(e:StorageEvent)=>{
      if(e.key!==draftKey&&e.key!==null||latest.current.draft!==saved.current)return
      saved.current=null
      setHistory(h=>({...h,draft:null}))
    }
    const hide=()=>{if(document.hidden)autosave()}
    addEventListener('pagehide',autosave)
    document.addEventListener('visibilitychange',hide)
    addEventListener('storage',changed)
    return ()=>{
      removeEventListener('pagehide',autosave)
      document.removeEventListener('visibilitychange',hide)
      removeEventListener('storage',changed)
    }
  },[])
  useEffect(()=>{
    let last=0
    const visit=async()=>{
      const turn=++last,code=shareCode(location.hash)
      if(code===null)return
      window.history.replaceState(window.history.state,'',location.pathname+location.search)
      try{
        const shared=await decodeShare(code)
        if(turn!==last)return
        const own=loadDraft()
        shares.current.set(shared,code)
        setHistory(h=>({...edit(h,shared),draft:h.draft??(own?null:shared),design:h.design+1}))
        setDialog(null)
        setNotice('Shared design opened. Undo returns to yours.')
      }catch{if(turn===last){setDialog(null);setNotice('This share link is not valid.')}}
    }
    void visit()
    const change=()=>void visit()
    addEventListener('hashchange',change)
    return ()=>{last=-1;removeEventListener('hashchange',change)}
  },[])
  useEffect(()=>{
    if(!c.artwork){studio.current?.configure(c);return}
    let active=true
    loadArtwork(c.artwork).then(()=>{
      if(active)studio.current?.configure(c)
    },()=>{
      if(active){
        studio.current?.configure({...c,artwork:undefined})
        setNotice('Could not load dial image.')
      }
    }).catch(error=>setHistory(()=>{throw error})) // The recovery screen shows errors thrown while React updates.
    return ()=>{active=false}
  },[c,started])
  useEffect(()=>{studio.current?.settings(session)},[session,started])
  useEffect(()=>{if(notice){const id=setTimeout(()=>setNotice(''),2800);return ()=>clearTimeout(id)}},[notice])
  useEffect(()=>{
    const sync=()=>setFull(!!document.fullscreenElement)
    const click=(e:PointerEvent)=>{if(!(e.target as Element).closest('.anchor,.popover'))setMenu(null)}
    const keys=(e:KeyboardEvent)=>{
      if(dialog||e.target instanceof HTMLInputElement)return
      if(e.key==='Escape'){if(menu)setMenu(null);else setFull(false)}
      if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'){e.preventDefault();if(e.shiftKey)redo();else undo()}
    }
    document.addEventListener('fullscreenchange',sync)
    document.addEventListener('pointerdown',click)
    document.addEventListener('keydown',keys)
    return ()=>{document.removeEventListener('fullscreenchange',sync);document.removeEventListener('pointerdown',click);document.removeEventListener('keydown',keys)}
  },[dialog,menu])
  return <main className={(full?'full ':'')+(collapse?'collapsed':'')}>
    <header>
      <div className="brand"><img alt="" src={import.meta.env.BASE_URL+'vellune.svg'}/>VELLUNE</div><div className="subtitle">Watch Studio</div>
      <div className="headTools">
        <Tool label="Undo" disabled={!past.length} action={undo}><Undo2/></Tool>
        <Tool label="Redo" disabled={!future.length} action={redo}><Redo2/></Tool>
        <i className="divider"/>
        <Tool label="Share" action={()=>setDialog('Share design')}><Share2/></Tool>
        <button className="library" aria-label="My builds" onClick={()=>setDialog('My builds')}><Grid2X2/><span>My builds</span></button>
        <button className="primary save" onClick={()=>setDialog('Save build')}><Bookmark/>Save<span> build</span></button>
      </div>
    </header>
    <div className="workspace">
      <div className={'stage'+(dark?' dark':'')+(light.background?' custom':'')} style={{backgroundColor:bg}}>
        <canvas key={attempt} ref={canvas} aria-label="3D watch. Drag to orbit and scroll or pinch to zoom."/>
        {problem?<div className="problem" role="alert"><p>{problem.text}</p><button className="outline" onClick={problem.retry}>Try again</button></div>
          :!ready&&<div className="stageLoading" role="status">Preparing your watch</div>}
        <div className={'titleBlock'+(view==='Macro'||view==='Bracelet'||zoom>1.25?' near':'')}>
          <button className="buildName anchor" aria-label="Choose preset" onClick={()=>open('presets')}><span>{build.name}</span><ChevronDown size={18}/></button>
          <div className="metadata">{c.size} mm <i/>{c.movement==='Manual'?'Hand-wound':c.movement+' Automatic'}</div>
        </div>
        <div className="stageTools">
          <button className="lightButton anchor" aria-label="Lighting" onClick={()=>open('lighting')}><Sun/><span>{light.environment}</span><ChevronDown size={14}/></button>
          <Tool label="Night preview" active={night} action={toggleNight}><Moon/></Tool>
          <Tool className="hidePanel" label={collapse?'Show customization':'Hide customization'} action={()=>setCollapse(!collapse)}>{collapse?<PanelRightOpen/>:<PanelRightClose/>}</Tool>
        </div>
        <div className="dock">
          <button className="viewButton anchor" aria-label="Camera views" onClick={()=>open('camera')}><Box/><span>{view}</span><ChevronDown size={14}/></button>
          <i className="divider"/>
          <Tool label="Zoom out" action={()=>studio.current?.rig.setZoom(zoom-.15)}><Minus/></Tool>
          <button className="percent" title="Reset camera" aria-label="Reset camera" onClick={()=>go('Perspective')}>{Math.round(zoom*100)}%</button>
          <Tool label="Zoom in" action={()=>studio.current?.rig.setZoom(zoom+.15)}><Plus/></Tool>
          <i className="divider"/>
          <Tool label="Auto rotate" active={auto} action={()=>{if(view==='Back')go('Perspective');update({auto:!auto})}}><Rotate3D/></Tool>
          <Tool label="Exploded view" className="anchor" active={explode>0} action={()=>{open('explosion');if(!explode&&menu!=='explosion'){go('Side');setMenu('explosion');update({explode:1})}}}><Layers/></Tool>
          <Tool label="Display time" className="anchor" active={live} action={()=>open('time')}><Clock3/></Tool>
          <i className="divider"/>
          <Tool label="Export PNG" disabled={!ready||!!problem} action={photo}><Camera/></Tool>
          <Tool label={full?'Exit fullscreen':'Fullscreen'} action={fullscreen}>{full?<Minimize/>:<Maximize/>}</Tool>
        </div>
        {menu&&<div className={'popover '+menu}>
          {menu==='presets'&&<>
            <div className="miniHeading">Design presets</div>
            {presets.map(p=><button key={p.name} onClick={()=>{replace({...p,parts:blankParts()});setMenu(null);if(view==='Back')go('Perspective')}}><Swatch hex={p.config.dial}/>{p.name}<small>{p.config.movement}</small></button>)}
          </>}
          {menu==='camera'&&<>{views.map(v=><button key={v} onClick={()=>go(v)}>{v}{v==='Back'&&<small>Case only</small>}{v===view&&<Check/>}</button>)}
            <button onClick={()=>go('Perspective')}><Scan/>Reset camera</button></>}
          {menu==='time'&&<>
            <Toggle label="Live local time" value={live} onChange={live=>update({live})}/>
            {live&&<LocalTime/>}
            <label className="textField">Fixed time<input type="time" value={session.time} onChange={e=>{if(e.target.value)update({time:e.target.value,live:false})}}/></label>
            <button className="outline" onClick={()=>update({live:false,time:'10:10'})}>Photography · 10:10</button>
          </>}
          {menu==='explosion'&&<>
            <Slider label="Component separation" value={explode} max={1} onChange={explode=>update({explode})}/>
            <button className="outline" onClick={()=>{update({explode:0});go('Perspective')}}>Reassemble</button>
          </>}
          {menu==='lighting'&&<>
            <div className="miniHeading">Lighting <Tool label="Close lighting" action={()=>setMenu(null)}><X/></Tool></div>
            <select aria-label="Environment" value={light.environment} onChange={e=>changeEnv(e.target.value as Environment)}>{environments.map(e=><option key={e}>{e}</option>)}</select>
            <Slider label="Environment intensity" value={light.intensity} onChange={intensity=>lighting({intensity})}/>
            <Slider label="Light direction" value={light.angle} max={360} step={1} units="°" onChange={angle=>lighting({angle})}/>
            <Slider label="Environment rotation" value={light.rotation} max={360} step={1} units="°" onChange={rotation=>lighting({rotation})}/>
            <Slider label="Exposure" value={light.exposure} min={.15} max={2.5} onChange={exposure=>lighting({exposure})}/>
            <Color label="Background" value={bg} onChange={background=>lighting({background})}/>
            <Choice label="Quality" items={qualities} value={quality} onChange={quality=>update({quality})}/>
            <button className="outline" onClick={()=>update({light:newSession.light})}>Reset lighting</button>
          </>}
        </div>}
      </div>
      <Inspector design={history.design} c={c} patch={patch} shuffle={()=>replace({...build,config:randomDesign(c),name:'Custom design'})} reset={()=>setDialog('Reset design')} details={()=>setDialog('Build summary')} night={night} toggleNight={toggleNight}/>
    </div>
    {dialog&&<Dialogs key={dialog} open={setDialog} dialog={dialog} build={build} replace={replace} collection={collection} store={store} reset={()=>{replace(starter);go('Perspective');setSession(newSession)}}/>}
    {notice&&!dialog&&<div className="notice" role="status">{notice}</div>}
  </main>
}
