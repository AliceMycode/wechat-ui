import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { applyTheme, type ResolvedTheme, resolveTheme, type ThemeMode } from '../lib/theme'

interface ThemeState {
  mode: ThemeMode
  theme: ResolvedTheme
  setMode: (mode: ThemeMode) => void
  toggle: () => void
}

export const useThemeStore = create<ThemeState>()(
  persist(
    (set, get) => ({
      mode: 'system',
      theme: resolveTheme('system'),
      setMode: (mode) => {
        const theme = resolveTheme(mode)
        applyTheme(theme)
        set({ mode, theme })
      },
      toggle: () => {
        const next: ResolvedTheme = get().theme === 'dark' ? 'light' : 'dark'
        applyTheme(next)
        set({ mode: next, theme: next })
      }
    }),
    {
      name: 'wechat.theme',
      partialize: (state) => ({ mode: state.mode }),
      onRehydrateStorage: () => (state) => {
        if (!state) {
          return
        }
        const theme = resolveTheme(state.mode)
        applyTheme(theme)
        state.theme = theme
      }
    }
  )
)
