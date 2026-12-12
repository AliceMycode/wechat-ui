import type { JSX } from 'react'
import { useThemeStore } from '../stores/theme'
import type { ThemeMode } from '../lib/theme'

const LABELS: Record<ThemeMode, string> = {
  system: '跟随系统',
  light: '浅色模式',
  dark: '深色模式'
}

const ICONS: Record<ThemeMode, JSX.Element> = {
  system: (
    <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true">
      <rect x="1" y="2" width="14" height="9" rx="1" fill="none" stroke="currentColor" />
      <path d="M5 14h6M8 11v3" stroke="currentColor" />
    </svg>
  ),
  light: (
    <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true">
      <circle cx="8" cy="8" r="3" fill="none" stroke="currentColor" />
      <path
        d="M8 1v2M8 13v2M1 8h2M13 8h2M3 3l1.4 1.4M11.6 11.6L13 13M13 3l-1.4 1.4M4.4 11.6L3 13"
        stroke="currentColor"
      />
    </svg>
  ),
  dark: (
    <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true">
      <path
        d="M13.5 10.2A5.8 5.8 0 0 1 5.8 2.5a5.8 5.8 0 1 0 7.7 7.7z"
        fill="none"
        stroke="currentColor"
        strokeLinejoin="round"
      />
    </svg>
  )
}

export default function ThemeToggle(): JSX.Element {
  const mode = useThemeStore((state) => state.mode)
  const theme = useThemeStore((state) => state.theme)
  const setMode = useThemeStore((state) => state.setMode)

  // 离开“跟随系统”时切到当前解析主题的反面，保证第一次点击一定有可见变化
  const next: ThemeMode =
    mode === 'system' ? (theme === 'dark' ? 'light' : 'dark') : mode === 'light' ? 'dark' : 'system'

  return (
    <button
      type="button"
      title={`主题：${LABELS[mode]}，点击切换`}
      aria-label={`主题：${LABELS[mode]}，点击切换`}
      onClick={() => setMode(next)}
      className={[
        'mx-1 flex h-7 w-7 items-center justify-center rounded',
        'text-[var(--wx-text-secondary)] transition-colors',
        'hover:bg-[var(--wx-hover)] hover:text-[var(--wx-text)]'
      ].join(' ')}
    >
      {ICONS[mode]}
    </button>
  )
}
