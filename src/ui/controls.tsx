import { Check, Pipette } from 'lucide-react'
import { type CSSProperties, type ReactNode } from 'react'

export function Tool({label,children,action,active,disabled,className=''}:{label:string,children:ReactNode,action:()=>void,active?:boolean,disabled?:boolean,className?:string}){
  return <button type="button" className={'tool '+className} title={label} aria-label={label} onClick={action} disabled={disabled} aria-pressed={active}>{children}</button>
}

export function Choice<T extends string|number>({label,items,value,onChange,unit=''}:{label:string,items:readonly T[],value:T,onChange:(v:T)=>void,unit?:string}){
  return <div className="field"><div className="label">{label}</div>
    <div className="choices" role="group" aria-label={label}>
      {items.map(item=><button type="button" key={item} onClick={()=>onChange(item)} aria-pressed={value===item}>{item}{unit}</button>)}
    </div>
  </div>
}

export function Toggle({label,value,onChange}:{label:string,value:boolean,onChange:(v:boolean)=>void}){
  return <button type="button" className="switch" role="switch" aria-checked={value} onClick={()=>onChange(!value)}>{label}<i/></button>
}

export function Slider({label,value,min=0,max=2,step=.01,onChange,units='%'}:{label:string,value:number,min?:number,max?:number,step?:number,onChange:(v:number)=>void,units?:string}){
  return <label className="field slider"><span className="label">{label}<span>{Math.round(value*(units==='%'?100:1))}{units}</span></span>
    <input type="range" aria-label={label} value={value} min={min} max={max} step={step} onChange={e=>onChange(Number(e.target.value))}/></label>
}

export function Color({label,value,onChange}:{label:string,value:string,onChange:(v:string)=>void}){
  return <label className="colorLine">{label}<span>{value.toUpperCase()}<input aria-label={label} type="color" value={value} onChange={e=>onChange(e.target.value)}/></span></label>
}

export function Swatch({hex,active=false}:{hex:string,active?:boolean}){
  return <span className="swatch" style={{'--base':hex} as CSSProperties}>{active&&<Check size={18} strokeWidth={2.5}/>}</span>
}

export function Swatches({label,value,colors,onChange,custom=false}:{label:string,value:string,colors:Record<string,string>,onChange:(v:string)=>void,custom?:boolean}){
  const name=Object.keys(colors).find(k=>colors[k]===value)
  return <div className="field"><div className="label">{label}<span>{name??value.toUpperCase()}</span></div>
    <div className="swatches" role="group" aria-label={label}>
      {Object.entries(colors).map(([name,hex])=><button type="button" key={name} onClick={()=>onChange(hex)} aria-label={name} title={name} aria-pressed={hex===value}><Swatch hex={hex} active={hex===value}/></button>)}
      {custom&&<label title="Custom dial color" className={'rainbow'+(!name?' selected':'')}><Pipette size={16}/><input aria-label="Custom dial color" type="color" value={value} onChange={e=>onChange(e.target.value)}/></label>}
    </div>
  </div>
}
