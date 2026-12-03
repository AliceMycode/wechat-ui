import { StrictMode } from 'react'
import ReactDOM from 'react-dom/client'
import 'weui/dist/style/weui.min.css'
import './styles/index.css'
import App from './App'
import { applyTheme, resolveTheme } from './lib/theme'
import { useThemeStore } from './stores/theme'

applyTheme(resolveTheme(useThemeStore.getState().mode))

ReactDOM.createRoot(document.getElementById('root') as HTMLElement).render(
  <StrictMode>
    <App />
  </StrictMode>
)
