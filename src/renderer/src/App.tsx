import { type JSX, useEffect } from 'react'
import { HashRouter } from 'react-router-dom'

import Icon from './components/Icon'
import TitleBar from './components/TitleBar'
import AppRoutes from './router'
import { useAuthStore } from './stores/auth'
import { useThemeStore } from './stores/theme'

export default function App(): JSX.Element {
  const status = useAuthStore((state) => state.status)
  const token = useAuthStore((state) => state.token)
  const restore = useAuthStore((state) => state.restore)

  useEffect(() => {
    void restore()
  }, [restore])

  useEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: dark)')
    const onChange = (): void => {
      const { mode, setMode } = useThemeStore.getState()
      if (mode === 'system') {
        setMode('system')
      }
    }
    media.addEventListener('change', onChange)
    return () => media.removeEventListener('change', onChange)
  }, [])

  return (
    <HashRouter>
      <div
        className={[
          'flex h-screen flex-col overflow-hidden bg-[var(--wx-bg)]',
          'text-[var(--wx-text)]'
        ].join(' ')}
      >
        <TitleBar />
        <main className="min-h-0 flex-1">
          {/* 无 token 时无需恢复登录态，直接进路由（会落到登录页）；有 token 才等待校验 */}
          {status === 'ready' || !token ? <AppRoutes /> : <BootScreen />}
        </main>
      </div>
    </HashRouter>
  )
}

function BootScreen(): JSX.Element {
  return (
    <div className="flex h-full items-center justify-center">
      <div
        className={[
          'flex flex-col items-center gap-4',
          'text-[var(--wx-text-secondary)]'
        ].join(' ')}
      >
        <div
          className={[
            'flex h-14 w-14 items-center justify-center rounded-2xl',
            'bg-[var(--wx-accent)] text-white'
          ].join(' ')}
        >
          <Icon name="wechat-logo" size={32} />
        </div>
        <span className="text-sm">正在恢复登录状态…</span>
      </div>
    </div>
  )
}
