import {createRoot} from 'react-dom/client'
import '@fontsource-variable/manrope'
import '@fontsource/cormorant-garamond/latin-600.css'
import './style.css'
import { App } from './App'
import { Recovery } from './ui/Recovery'
createRoot(document.getElementById('root')!).render(<Recovery><App/></Recovery>)
