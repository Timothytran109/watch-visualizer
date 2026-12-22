import { useState } from 'react'
import { sizes, type Config } from '../config'
import { dimensions } from '../watch/shared'
import { Choice, Slider } from './controls'

// Top-down dimension diagram. Both comparisons use the same mm-to-viewBox scale.
function WristDiagram({width,diameter,length,color}:{width:number,diameter:number,length:number,color:string}){
  return <figure>
    <svg viewBox="-40 -46 80 92" role="img" aria-label={diameter+' mm case on a '+width+' mm wide wrist'}>
      <rect x="-41" width="82" y={-width/2} height={width} fill="#e9e1d6"/>
      <rect x="-10" width="20" y={-width/2} height={width} fill="#aeada8"/>
      <rect x="-12" width="24" y={-length/2} height={length} rx="1" fill="#62625d"/>
      <circle r={diameter/2} fill="#f4f3ef" stroke="#55564f" strokeWidth=".6"/>
      <circle r={diameter/2-3.3} fill={color}/>
      <path d="M-8 -5 0 0 11 -6" fill="none" stroke="#fff" strokeWidth="1.3"/>
      {[-1,1].map(sign=><path key={sign} d={'M-40 '+width/2*sign+'h80'} stroke="#897969" strokeWidth=".7" strokeDasharray="2 1"/>)}
    </svg>
    <figcaption><strong>{diameter} mm case</strong><small>{length} mm lug to lug</small><small>{Math.round(length/width*100)}% of wrist width</small></figcaption>
  </figure>
}

export function FitGuide({c,apply}:{c:Config,apply:(size:Config['size'])=>void}){
  const [compare,setCompare]=useState<Config['size']>(c.size===40?36:40)
  const [circ,setCirc]=useState(170)
  const [measured,setMeasured]=useState<number>()
  const [length,setLength]=useState(2*dimensions(c).lugY)
  const width=measured??Math.round(circ/Math.PI)
  return <>
    <p className="note">Both diagrams use the same scale. Enter the flat width across the top of your wrist for a better estimate. Circumference alone assumes a circular wrist.</p>
    <div className="comparison">
      <WristDiagram diameter={c.size} width={width} color={c.dial} length={length}/>
      <WristDiagram diameter={compare} width={width} color={c.dial} length={dimensions({...c,size:compare}).lugY*2}/>
    </div>
    <div className="measurements">
      <Choice label="Compare with" value={compare} items={sizes} unit=" mm" onChange={setCompare}/>
      <Slider label="Wrist circumference" units=" mm" value={circ} min={120} max={240} step={1} onChange={v=>{setCirc(v);setMeasured(undefined)}}/>
      <Slider label={measured?'Measured wrist width':'Estimated wrist width'} units=" mm" value={width} min={35} max={85} step={1} onChange={setMeasured}/>
      <Slider label="First lug-to-lug length" units=" mm" value={length} min={c.size} max={60} step={1} onChange={setLength}/>
    </div>
    <p className="note">The length slider only changes the diagram. Wrist shape, curved lugs and end links can change the fit. This is an estimate.</p>
    <button className="primary wide" onClick={()=>apply(compare)}>Use {compare} mm case</button>
  </>
}

export function NH38Reference({c}:{c:Config}){
  const [blank,setBlank]=useState(28.5)
  const opening=2*dimensions(c).dialR
  const overlap=(blank-opening)/2
  return <details className="reference">
    <summary>NH38A dimensions & dial clearance</summary>
    <p className="note">The <a href="https://www.timemodule.com/upload/category/27/spec_sheet/NH38_SS.pdf" target="_blank" rel="noreferrer">TMI drawing</a> gives a 27.40 mm movement, 29.36 mm with spacer, and 5.32 mm height. Page 8 shows a 28.50 ± 0.05 mm dial with the crown at 3.</p>
    {c.openHeart&&<p className="note">Opening center from hand axis, 6.827 mm left and 0.558 mm down. Maximum diameter 10.00 mm. The preview uses 7.60 mm.</p>}
    <label className="textField">Your dial diameter (mm)
      <input type="number" min="1" max="60" step=".01" value={blank||''} onChange={e=>setBlank(Number(e.target.value))}/>
    </label>
    <p className="note">Modeled opening is {opening.toFixed(2)} mm. {blank>0&&blank<=60?(overlap>0?'Dial extends '+overlap.toFixed(2)+' mm past each edge.':'Dial has no overlap. Radial gap is '+Math.abs(overlap).toFixed(2)+' mm.'):'Enter a diameter from 1 to 60 mm.'}</p>
    <p className="note">This compares two circles only. Confirm the actual case seat, rehaut opening, dial feet and spacer with your supplier.</p>
  </details>
}
