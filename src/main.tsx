import {createRoot} from 'react-dom/client'
import {useEffect,useRef} from 'react'
import {Studio,newSession} from './scene/studio'
import {initial} from './config'

function Preview(){
 const ref=useRef<HTMLCanvasElement>(null)
 useEffect(()=>{
   const studio=new Studio(ref.current!,()=>{})
   studio.configure(initial)
   studio.settings(newSession)
   return ()=>studio.dispose()
 },[])
 return <canvas ref={ref} style={{width:'100vw',height:'100dvh',background:'#e9e8e4',display:'block'}}/>
}
createRoot(document.getElementById('root')!).render(<Preview/>)
