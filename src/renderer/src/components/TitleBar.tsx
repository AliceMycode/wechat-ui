import { type CSSProperties, type JSX, type ReactNode, useState } from 'react'
import Icon from './Icon'
import ThemeToggle from './ThemeToggle'

const dragStyle: CSSProperties = { WebkitAppRegion: 'drag' } as CSSProperties
const noDragStyle: CSSProperties = { WebkitAppRegion: 'no-drag' } as CSSProperties

interface WindowButtonProps {
  label: string
  onClick: () => void
  danger?: boolean
  children: ReactNode
}

function WindowButton({ label, onClick, danger, children }: WindowButtonProps): JSX.Element {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      onClick={onClick}
      style={noDragStyle}
      className={[
        'flex h-9 w-11 items-center justify-center',
        'text-[var(--wx-text-secondary)] transition-colors',
        danger ? 'hover:bg-[var(--wx-danger)] hover:text-white' : 'hover:bg-[var(--wx-hover)]'
      ].join(' ')}
    >
      {children}
    </button>
  )
}

export default function TitleBar(): JSX.Element {
  // 记录窗口是否已最大化，用于在最大化 / 还原图标之间切换
  const [maximized, setMaximized] = useState(false)

  return (
    <header
      style={dragStyle}
      className={[
        'flex h-9 shrink-0 select-none items-center justify-between',
        'border-b border-[var(--wx-border)] bg-[var(--wx-titlebar)] pl-4'
      ].join(' ')}
    >
      <span className="text-xs tracking-wide text-[var(--wx-text-secondary)]">微信</span>
      <div className="flex h-full items-center">
        <div style={noDragStyle}>
          <ThemeToggle />
        </div>
        <WindowButton label="最小化" onClick={() => void window.api.minimize()}>
          <Icon name="minimize" size={24} />
        </WindowButton>
        <WindowButton
          label={maximized ? '还原' : '最大化'}
          onClick={() => void window.api.toggleMaximize().then(setMaximized)}
        >
          <Icon name={maximized ? 'restore' : 'maximize'} size={24} />
        </WindowButton>
        <WindowButton label="关闭" danger onClick={() => void window.api.close()}>
          <Icon name="close" size={24} />
        </WindowButton>
      </div>
    </header>
  )
}
