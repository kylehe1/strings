import '@fontsource-variable/jetbrains-mono'
import '@fontsource-variable/manrope'
import { createRoot } from 'react-dom/client'
import { App } from './App'
import { load } from './store'
import './styles.css'

void load()
createRoot(document.getElementById('root')!).render(<App />)
