import { Component, useEffect, useRef, useState, type ReactNode } from 'react'
import { download } from '../builds'

// The raw key, not src/draft.ts, so a damaged draft can still be downloaded.
const draftKey='vellune:draft:1'
function readDraft(){
  try{return localStorage.getItem(draftKey)}catch{return null}
}
function startFresh(){
  try{localStorage.removeItem(draftKey)}catch{/* Reload even when storage is blocked. */}
  // Unlike location.hash='', this fires no hashchange and leaves no bare '#'.
  history.replaceState(null,'',location.pathname+location.search)
  location.reload()
}

function RecoveryScreen(){
  const heading=useRef<HTMLHeadingElement>(null)
  const [draft]=useState(readDraft)
  useEffect(()=>heading.current?.focus(),[])
  return <main style={{overflow:'auto'}}>
    <div style={{margin:'auto',padding:24,maxWidth:480,textAlign:'center'}}>
      <div role="alert">
      <h2 ref={heading} tabIndex={-1} style={{outline:'none'}}>Something went wrong</h2>
      <p>Your saved builds are safe in this browser. Reload the page to continue, or start fresh with the default design.</p>
      </div>
      <div style={{display:'flex',flexWrap:'wrap',justifyContent:'center',gap:10,marginTop:24}}>
        <button className="primary" onClick={()=>location.reload()}>Reload</button>
        {draft!==null&&<button className="outline" onClick={()=>
          download(new Blob([draft],{type:'application/json'}),'vellune-design.json')}>Download my design</button>}
        <button className="outline" onClick={startFresh}>Start fresh</button>
      </div>
    </div>
  </main>
}

export class Recovery extends Component<{children:ReactNode},{failed:boolean}>{
  state={failed:false}
  static getDerivedStateFromError(){return {failed:true}}
  render(){return this.state.failed?<RecoveryScreen/>:this.props.children}
}
