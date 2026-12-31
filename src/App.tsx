import { loadArtwork } from './artwork'
import { useEffect, useRef, useState } from 'react'
import { Bookmark, Grid2X2, Redo2, Undo2, ChevronDown, Check, Sun, Moon, Camera, Maximize, Minimize, Box, Rotate3D, Layers, Minus, Plus, Clock3, Scan, PanelRightClose, PanelRightOpen, X } from 'lucide-react'
import { presets, randomDesign, type Config } from './config'
import { starter, key, loadCollection, type Saved, type Build, download, blankParts } from './builds'
import { Studio, newSession, qualities, type Session } from './scene/studio'
import { backdrop, environments, type Environment, type LightOptions } from './scene/light'
import { views, type View } from './scene/camera'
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

export function App(){
  const [history,setHistory]=useState({past:[] as Build[],current:starter,future:[] as Build[]})
  const {current:build,past,future}=history
  const c=build.config
  const [session,setSession]=useState<Session>(newSession)
  const [zoom,setZoom]=useState(1)
  const [full,setFull]=useState(false)
  const [collapse,setCollapse]=useState(false)
  const [menu,setMenu]=useState<Menu|null>(null)
  const [dialog,setDialog]=useState<Dialog|null>(null)
  const [collection,setCollection]=useState<Saved[]>([])
  const [error,setError]=useState('')
  const [notice,setNotice]=useState('')
  const [blocked,setBlocked]=useState(false)
  const canvas=useRef<HTMLCanvasElement>(null)
  const studio=useRef<Studio|null>(null)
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
  const replace=(current:Build)=>setHistory(h=>({past:[...h.past.slice(-49),h.current],current,future:[]}))
  const patch=(v:Partial<Config>)=>replace({...build,config:{...c,...v}})
  const undo=()=>setHistory(h=>!h.past.length?h:{past:h.past.slice(0,-1),current:h.past.at(-1)!,future:[h.current,...h.future]})
  const redo=()=>setHistory(h=>!h.future.length?h:{past:[...h.past,h.current],current:h.future[0],future:h.future.slice(1)})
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
    try{
      studio.current=new Studio(canvas.current!,value=>{setZoom(value);setSession(s=>s.auto?{...s,auto:false}:s)})
    }catch{setError('WebGL 2 is unavailable. Enable hardware acceleration or use a WebGL 2 browser.')}
    return ()=>studio.current?.dispose()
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
    })
    return ()=>{active=false}
  },[c])
  useEffect(()=>{studio.current?.settings(session)},[session])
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
      <div className="brand"><img alt="" src="/vellune.svg"/>VELLUNE</div><div className="subtitle">Watch Studio</div>
      <div className="headTools">
        <Tool label="Undo" disabled={!past.length} action={undo}><Undo2/></Tool>
        <Tool label="Redo" disabled={!future.length} action={redo}><Redo2/></Tool>
        <i className="divider"/>
        <button className="library" aria-label="My builds" onClick={()=>setDialog('My builds')}><Grid2X2/><span>My builds</span></button>
        <button className="primary save" onClick={()=>setDialog('Save build')}><Bookmark/>Save<span> build</span></button>
      </div>
    </header>
    <div className="workspace">
      <div className={'stage'+(dark?' dark':'')+(light.background?' custom':'')} style={{backgroundColor:bg}}>
        <canvas ref={canvas} aria-label="3D watch. Drag to orbit and scroll or pinch to zoom."/>
        {error&&<p className="problem">{error}</p>}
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
          <Tool label="Export PNG" action={photo}><Camera/></Tool>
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
      <Inspector c={c} patch={patch} shuffle={()=>replace({...build,config:randomDesign(c),name:'Custom design'})} reset={()=>setDialog('Reset design')} details={()=>setDialog('Build summary')} night={night} toggleNight={toggleNight}/>
    </div>
    {dialog&&<Dialogs key={dialog} open={setDialog} dialog={dialog} build={build} replace={replace} collection={collection} store={store} reset={()=>{replace(starter);go('Perspective');setSession(newSession)}}/>}
    {notice&&!dialog&&<div className="notice" role="status">{notice}</div>}
  </main>
}
