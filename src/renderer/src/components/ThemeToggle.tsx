import type { JSX } from 'react'
import { useThemeStore } from '../stores/theme'
import type { ThemeMode } from '../lib/theme'
import Icon from './Icon'

const LABELS: Record<ThemeMode, string> = {
  system: '跟随系统',
  light: '浅色模式',
  dark: '深色模式'
}

const ICONS: Record<ThemeMode, JSX.Element> = {
  system: <Icon name="monitor" size={16} />,
  light: <Icon name="sun" size={16} />,
  dark: <Icon name="moon" size={16} />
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
