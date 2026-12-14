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
        // 显式浅色 / 深色可以同步落定；同时让主进程切换 DWM 亚克力的明暗
        if (mode !== 'system') {
          applyTheme(mode)
          set({ mode, theme: mode })
          void window.api.setNativeTheme(mode)
          return
        }
        // 跟随系统：先恢复 nativeTheme.system，再以主进程解析出的系统主题为准，
        // 避免沿用上一种模式留下的原生主题
        void window.api.setNativeTheme('system').then((isDark) => {
          const theme = isDark ? 'dark' : 'light'
          applyTheme(theme)
          set({ mode, theme })
        })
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
        // 启动时同步一次原生主题，保证 DWM 亚克力与持久化的明暗一致
        void window.api.setNativeTheme(state.mode)
        // 不通知订阅者，不触发重渲染
        // 不触发 setItem()，不写 storage
        state.theme = theme
      }
    }
  )
)
