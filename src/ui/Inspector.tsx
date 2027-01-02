import { useRef, useState, type ReactNode } from 'react'
import { ChevronDown, ChevronRight, ListChecks, Shuffle, RotateCcw, Upload } from 'lucide-react'
import { prepareArtwork } from '../artwork'
import { hasDate, chapterRings, caseShapes, secondHands, crownPositions, insertMaterials, insertScales, insertColors, dialLabel, type Config, type Pigment, sizes, cases, metals, markers, crystals, straps, bezels, finishes, hands, movements, pigments, dials, leathers, colorName, inkFor, weekdays } from '../config'
import { Choice, Swatches, Color, Toggle, Slider, Tool } from './controls'

const groups=['Case & bezel','Dial','Hands','Indices','Bracelet','Crystal','Movement','Lume','Branding'] as const
type Group=typeof groups[number]
type Change=(patch:Partial<Config>)=>void
const paths:Record<Group,ReactNode>={
  'Case & bezel':<><circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="6.1"/><path d="M5.5 7.4 6 2h12l.5 5.4m-13 9.2L6 22h12l.5-5.4M20 10.5h2v3h-2"/></>,
  Dial:<><circle cx="12" cy="12" r="9"/>{Array.from({length:12},(_,i)=><path key={i} transform={'rotate('+i*30+' 12 12)'} d={i%3===0?'M12 5v2.6':'M12 5v1.5'}/>)}<circle cx="12" cy="12" r=".65"/></>,
  Hands:<><circle cx="11" cy="13" r="1.6"/><path d="m11.2 11.5 6.6-6.9 3.7-2-1.9 3.7-7 6.6m-3.1.2-5.8-5L2 5l3.3 1.3 5.1 5.3M4 20l6-6"/></>,
  Indices:<>{Array.from({length:12},(_,i)=><rect key={i} transform={'rotate('+i*30+' 12 12)'} x={i%3===0?11.2:11.5} y="2.5" width={i%3===0?1.6:1} height={i%3===0?4.5:3.4} strokeWidth=".9"/>)}</>,
  Bracelet:<><rect x="5" y="2" width="14" height="20" rx="1.5"/><path d="M9 2v20m6-20v20M5 7h4m6 0h4M5 12h4m6 0h4M5 17h4m6 0h4M9 4.5h6m-6 5h6m-6 5h6m-6 5h6"/></>,
  Crystal:<><path d="m2 13 3-5q7-4 14 0l3 5v3c0 4-20 4-20 0z"/><path d="M2 13c0 4 20 4 20 0M6 11l2-2m1 3 3-3"/></>,
  Movement:<><circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/>{Array.from({length:12},(_,i)=><path key={i} transform={'rotate('+i*30+' 12 12)'} strokeWidth="2.2" d="M12 2.2v1.6"/>)}<path d="M12 4v5m0 6v5M4 12h5m6 0h5"/></>,
  Lume:<><path d="M19.7 15.2A8.8 8.8 0 0 1 8.8 4.3a8.8 8.8 0 1 0 10.9 10.9Z"/><path d="m16 2 .9 4.1L21 7l-4.1.9L16 12l-.9-4.1L11 7l4.1-.9Z"/></>,
  Branding:<path d="M4 8V4h16v4m-8-4v16m-4 0h8"/>
}
const alloyColors={'Steel':'#bbbec2','Yellow gold':'#e6b356','Rose gold':'#e3a182','Two-tone':'#aa977c'}
function Alloy({label,value,onChange,dual}:{label:string}&(
  {dual:true,value:Config['caseMetal'],onChange:(value:Config['caseMetal'])=>void}|
  {dual?:false,value:Config['handMetal'],onChange:(value:Config['handMetal'])=>void})){
  return <div className="field"><div className="label">{label}<span>{value==='Steel'?'Stainless steel':value}</span></div>
    <div className="alloys" role="group" aria-label={label}>{(dual?cases:metals).map(item=>
      <button type="button" key={item} aria-pressed={value===item} onClick={()=>{if(dual)onChange(item);else if(item!=='Two-tone')onChange(item)}}><i className={item==='Two-tone'?'bicolor':''} style={{backgroundColor:alloyColors[item]}}/>{item}</button>)}</div>
  </div>
}

function LumePicker({label,value,onChange,day}:{label:string,value:Pigment,onChange:(p:Pigment)=>void,day:boolean}){
  const colors=day?['#d4e3ed','#d1e8c4','#ffdf70','#f0d399']:['#49bfff','#57ffa1','#fff445','#ffae56']
  return <div className="lumeRow">{label}<div role="group" aria-label={label}>{pigments.map((name,i)=>
    <button type="button" key={name} aria-pressed={value===name} aria-label={name} title={name} style={{backgroundColor:colors[i]}} onClick={()=>onChange(name)}/>)}</div></div>
}

function DialArtwork({c,patch}:{c:Config,patch:Change}){
  const [error,setError]=useState('')
  const [loading,setLoading]=useState(false)
  const input=useRef<HTMLInputElement>(null)
  return <>
    <div className="actions" style={{marginTop:0}}>
      <label className="outline file"><Upload/>{loading?'Preparing…':c.artwork?'Replace image':'Upload dial image'}
        <input ref={input} type="file" disabled={loading} accept="image/png,image/jpeg,image/webp" aria-label="Upload dial image" onChange={async e=>{
          const file=e.target.files?.[0]
          if(!file)return
          e.target.value=''
          setLoading(true)
          setError('')
          try{
            const artwork=await prepareArtwork(file)
            if(input.current)patch({artwork,artScale:1,artRotation:0})
          }catch(err){
            setError(err instanceof Error?err.message:'Choose a valid PNG, JPEG or WebP image.')
          }finally{setLoading(false)}
        }}/>
      </label>
      {c.artwork&&<button type="button" disabled={loading} className="outline" onClick={()=>{
        setError('')
        patch({artwork:undefined,artScale:undefined,artRotation:undefined})
      }}>Remove image</button>}
    </div>
    {error&&<p role="alert" className="note">{error}</p>}
    {c.artwork&&<>
      <Slider label="Image scale" value={c.artScale??1} min={.1} max={2} onChange={artScale=>patch({artScale})}/>
      <Slider label="Image rotation" value={c.artRotation??0} min={-180} max={180} step={1} units="°" onChange={artRotation=>patch({artRotation})}/>
    </>}
  </>
}

const isSoftStrap=(c:Config)=>c.bracelet==='Leather'||c.bracelet==='Rubber'||c.bracelet==='NATO'

function InsertControls({c,patch}:{c:Config,patch:Change}){
  const primary=c.insertColor??'#12141a'
  const second=c.insertSecond
  return <>
    <Swatches label="Insert color" colors={insertColors} value={primary} onChange={insertColor=>patch({insertColor})}/>
    <Color label="Custom primary insert" value={primary} onChange={insertColor=>patch({insertColor})}/>
    <Toggle label="Two-tone insert" value={second!==undefined} onChange={on=>patch({
      insertSecond:on?Object.values(insertColors).find(hex=>hex!==primary)??'#a62b35':undefined
    })}/>
    {second!==undefined&&<>
      <Swatches label="Second insert color" colors={insertColors} value={second} onChange={insertSecond=>patch({insertSecond})}/>
      <Color label="Custom secondary insert" value={second} onChange={insertSecond=>patch({insertSecond})}/>
      <p className="note">The first color fills the top half. The second color fills the bottom half.</p>
    </>}
    <Choice label="Insert material" items={insertMaterials} value={c.insertMaterial??'Ceramic'} onChange={insertMaterial=>patch({insertMaterial})}/>
    <Choice label="Insert scale" items={insertScales} value={c.insertScale??'Elapsed'} onChange={insertScale=>patch({insertScale})}/>
  </>
}

function Taper({c,patch}:{c:Config,patch:Change}){
  // The thumb rests at the midpoint while the original taper is active.
  return <>
    <label className="field slider"><span className="label">Taper<span>{c.taper===undefined?'Original':c.taper+' mm'}</span></span>
      <input type="range" aria-label="Taper" aria-valuetext={c.taper===undefined?'Original':c.taper+' mm'} min={0} max={6} step={1} value={c.taper??3}
        onChange={e=>patch({taper:Number(e.target.value)})}
        onPointerUp={e=>{if(c.taper===undefined)patch({taper:Number(e.currentTarget.value)})}}/>
    </label>
    {c.taper!==undefined&&<button type="button" className="outline" onClick={()=>patch({taper:undefined})}>Use original taper</button>}
    <p className="note">Total width reduction from the lugs to the clasp.</p>
  </>
}

function Options({group,design,c,patch,night,toggleNight}:{group:Group,design:number,c:Config,patch:Change,night:boolean,toggleNight:()=>void}){
  switch(group){
    case 'Case & bezel':return <>
      <Choice label="Case shape" items={caseShapes} value={c.caseShape??'Classic'} onChange={caseShape=>patch({caseShape})}/>
      <Choice label="Diameter" value={c.size} items={sizes} unit=" mm" onChange={size=>patch({size})}/>
      <Alloy label="Case metal" value={c.caseMetal} dual onChange={caseMetal=>patch({caseMetal})}/>
      <Choice label="Crown position" items={crownPositions} unit=" o'clock" value={c.crownPosition??3} onChange={crownPosition=>patch({crownPosition})}/>
      <Toggle label="Crown guards" value={c.crownGuards??false} onChange={crownGuards=>patch({crownGuards})}/>
      <p className="note">Crown positions are illustrative. The dial openings do not move.</p>
      <Choice label="Bezel" value={c.bezel} items={bezels} onChange={bezel=>patch({bezel})}/>
      <Choice label="Chapter ring" items={chapterRings} value={c.chapterRing??'Original'} onChange={chapterRing=>patch({chapterRing})}/>
      <Alloy label="Bezel metal" value={c.bezelMetal} onChange={bezelMetal=>patch({bezelMetal})}/>
      {c.bezel==='Dive'&&<InsertControls c={c} patch={patch}/>}
    </>
    case 'Dial':return <>
      <Swatches label="Dial color" colors={dials} custom value={c.dial} onChange={dial=>patch({dial,...(c.ink===inkFor(c.dial)?{ink:inkFor(dial)}:{})})}/>
      <Choice label="Finish" items={finishes} value={c.finish} onChange={finish=>patch({finish})}/>
      <DialArtwork key={design} c={c} patch={patch}/>
    </>
    case 'Hands':return <>
      <Choice label="Style" items={hands} value={c.hands} onChange={hands=>patch({hands})}/>
      <Alloy label="Hour and minute" value={c.handMetal} onChange={handMetal=>patch({handMetal})}/>
      <Toggle label="Custom hour color" value={c.hourColor!==undefined} onChange={on=>patch({hourColor:on?c.secondColor:undefined})}/>
      {c.hourColor!==undefined&&<Color label="Hour enamel" value={c.hourColor} onChange={hourColor=>patch({hourColor})}/>}
      <Toggle label="Custom minute color" value={c.minuteColor!==undefined} onChange={on=>patch({minuteColor:on?c.secondColor:undefined})}/>
      {c.minuteColor!==undefined&&<Color label="Minute enamel" value={c.minuteColor} onChange={minuteColor=>patch({minuteColor})}/>}
      <Choice label="Seconds hand style" items={secondHands} value={c.secondHand??'Classic'} onChange={secondHand=>patch({secondHand})}/>
      <Color label="Seconds hand" value={c.secondColor} onChange={secondColor=>patch({secondColor})}/>
    </>
    case 'Indices':return <>
      <Choice label="Style" items={markers} value={c.indices} onChange={indices=>patch({indices})}/>
      <Alloy label="Index metal" value={c.indexMetal} onChange={indexMetal=>patch({indexMetal})}/>
    </>
    case 'Bracelet':return <>
      <Choice label="Style" items={straps} value={c.bracelet} onChange={bracelet=>patch({bracelet})}/>
      {isSoftStrap(c)?<>
        <Swatches label={c.bracelet==='Leather'?'Leather shades':'Strap shades'} colors={leathers} value={c.leather} onChange={leather=>patch({leather})}/>
        <Color label={c.bracelet==='Leather'?'Leather color':'Strap color'} value={c.leather} onChange={leather=>patch({leather})}/>
      </>:c.bracelet!=='Mesh'&&<Alloy label="Center links" value={c.centerMetal} onChange={centerMetal=>patch({centerMetal})}/>}
      <Alloy label={isSoftStrap(c)?'Clasp':c.bracelet==='Mesh'?'Mesh metal':'Outer links'} value={c.outerMetal} onChange={outerMetal=>patch({outerMetal})}/>
      <Taper c={c} patch={patch}/>
    </>
    case 'Crystal':return <>
      <Choice label="Sapphire profile" items={crystals} value={c.crystal} onChange={crystal=>patch({crystal})}/>
      {hasDate(c)&&<Toggle label="Date magnifier" value={c.magnifier} onChange={magnifier=>patch({magnifier})}/>}
    </>
    case 'Movement':return <>
      <Choice label="Caliber" items={movements} value={c.movement} onChange={movement=>patch({movement})}/>
      {c.movement==='NH38'?<>
        <Toggle label="Open heart" value={c.openHeart} onChange={openHeart=>patch({openHeart})}/>
        <p className="note">Three hands, no date. The balance opening follows the <a href="https://www.timemodule.com/upload/category/27/spec_sheet/NH38_SS.pdf#page=8" target="_blank" rel="noreferrer">NH38A drawing</a>. Check the actual dial and case before purchase.</p>
      </>:!hasDate(c)?<p className="note">Hand-wound concept with three hands, no date and no rotor.</p>:<>
        {c.movement==='NH34'&&<>
          <Slider label="GMT offset" min={-12} max={14} step={1} units=" h" value={c.gmtOffset??0} onChange={gmtOffset=>patch({gmtOffset})}/>
          <p className="note">The red arrow shows a second time on the 24-hour scale. Offset is relative to the main hands. The date stays fixed.</p>
        </>}
        <Slider label="Date" min={1} max={31} step={1} units="" value={c.date} onChange={date=>patch({date})}/>
        {c.movement==='NH36'&&<Choice label="Day" items={weekdays} value={c.weekday} onChange={weekday=>patch({weekday})}/>}
      </>}
      <p className="note">Movement visualization is illustrative. Fit is unverified.</p>
    </>
    case 'Lume':return <>
      <Toggle label="Night preview" value={night} onChange={toggleNight}/>
      <div className="field"><div className="label">Daylight pigment</div>
        <LumePicker label="Hands" day value={c.handPigment} onChange={handPigment=>patch({handPigment})}/>
        <LumePicker label="Indices" day value={c.indexPigment} onChange={indexPigment=>patch({indexPigment})}/>
      </div>
      <div className="field nightPick"><div className="label">Night emission</div>
        <LumePicker label="Hands" day={false} value={c.handGlow} onChange={handGlow=>patch({handGlow})}/>
        <LumePicker label="Indices" day={false} value={c.indexGlow} onChange={indexGlow=>patch({indexGlow})}/>
      </div>
      <Slider label="Intensity" value={c.lume} onChange={lume=>patch({lume})}/>
      <p className="note">Simulated glow. Actual color and brightness vary by product.</p>
    </>
    case 'Branding':return <>
      <Toggle label="Show branding" value={c.branding} onChange={branding=>patch({branding})}/>
      {c.branding&&<>
        <label className="textField">Brand<input maxLength={24} value={c.brand} onChange={e=>patch({brand:e.target.value})}/></label>
        <label className="textField">Secondary text<input maxLength={24} value={dialLabel(c)} onChange={e=>patch(c.movement==='Manual'?{manualSecondary:e.target.value}:{secondary:e.target.value})}/></label>
        <Color label="Text color" value={c.ink} onChange={ink=>patch({ink})}/>
      </>}
    </>
  }
}

interface Props {
  design:number // a new number drops an image still being prepared for the design before it
  c:Config
  patch:Change
  shuffle:()=>void
  reset:()=>void
  details:()=>void
  night:boolean
  toggleNight:()=>void
}
export function Inspector({design,c,patch,shuffle,reset,details,night,toggleNight}:Props){
  const [active,setActive]=useState<Group|null>('Dial')
  const scroll=useRef<HTMLDivElement>(null)
  const values=[c.size+' mm · '+c.bezel,colorName(c),c.hands,c.indices,c.bracelet,c.crystal+' sapphire',c.movement,c.handGlow===c.indexGlow?c.indexGlow:'Mixed',c.branding?c.brand:'Off']
  function open(group:Group){
    setActive(active===group?null:group)
    requestAnimationFrame(()=>{
      const area=scroll.current, panel=area?.querySelector<HTMLElement>('.expanded')
      if(!area||!panel)return
      const end=panel.offsetTop+panel.offsetHeight
      if(end>area.scrollTop+area.clientHeight||panel.offsetTop<area.scrollTop)
        area.scrollTo({top:Math.min(panel.offsetTop,end-area.clientHeight+18),behavior:'smooth'})
    })
  }
  return <aside>
    <div className="panelTitle"><h2>Customize</h2>
      <Tool label="Randomize design" action={shuffle}><Shuffle/></Tool><Tool label="Reset design" action={reset}><RotateCcw/></Tool>
    </div>
    <div className="accordion" ref={scroll}>
      {groups.map((name,i)=><section key={name} className={active===name?'expanded':''}>
        <button type="button" className="sectionHead" aria-expanded={active===name} onClick={()=>open(name)}>
          <svg className="partIcon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.24" strokeLinecap="round" strokeLinejoin="round" aria-hidden>{paths[name]}</svg>
          {name}<span>{active===name?'':values[i]}</span><ChevronDown size={16}/>
        </button>
        {active===name&&<div className="options"><Options group={name} design={design} c={c} patch={patch} night={night} toggleNight={toggleNight}/></div>}
      </section>)}
    </div>
    <div className="panelFooter"><button type="button" className="details" onClick={details}><ListChecks/>Build summary<ChevronRight/></button></div>
  </aside>
}
