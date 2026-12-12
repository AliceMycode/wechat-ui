import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { applyTheme, type ResolvedTheme, resolveTheme, type ThemeMode } from '../lib/theme'

interface ThemeState {
  mode: ThemeMode
  theme: ResolvedTheme
  setMode: (mode: ThemeMode) => void
}

export const useThemeStore = create<ThemeState>()(
  persist(
    (set) => ({
      mode: 'system',
      theme: resolveTheme('system'),
      setMode: (mode) => {
        const theme = resolveTheme(mode)
        applyTheme(theme)
        set({ mode, theme })
      }
    }),
    {
      name: 'wechat.theme',
      partialize: (state) => ({ mode: state.mode }),
      // 水合回调
      onRehydrateStorage: () => (state) => {
        if (!state) {
          return
        }
        const theme = resolveTheme(state.mode)
        applyTheme(theme)
        // 不通知订阅者，不触发重渲染
        // 不触发 setItem()，不写 storage
        state.theme = theme
      }
    }
  )
)
