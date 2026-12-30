import { type CSSProperties, type JSX, type ReactNode, useEffect, useState } from 'react'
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
      data-tooltip={label}
      aria-label={label}
      onClick={onClick}
      style={noDragStyle}
      className={[
        'flex h-9 w-11 items-center justify-center',
        'text-[var(--wx-icon)] transition-colors',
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
  // 记录窗口是否已置顶，用于置顶图标高亮
  const [alwaysOnTop, setAlwaysOnTop] = useState(false)

  // 最小化/最大化（含双击标题栏）后主进程会自动取消置顶，这里同步图标状态
  useEffect(() => window.api.onAlwaysOnTopChanged(setAlwaysOnTop), [])
  // 同步最大化/还原状态（含双击标题栏），用于切换图标及禁用置顶按钮
  useEffect(() => window.api.onMaximizedChanged(setMaximized), [])

  return (
    <header
      style={dragStyle}
      className={[
        'flex h-9 shrink-0 select-none items-center justify-end',
        'bg-[var(--wx-titlebar)] pl-4'
      ].join(' ')}
    >
      <div className="flex h-full items-center">
        <div style={noDragStyle} className="flex items-center">
          <button
            type="button"
            data-tooltip={
              maximized ? '最大化状态下不可置顶' : alwaysOnTop ? '取消置顶' : '置顶窗口'
            }
            aria-label={maximized ? '最大化状态下不可置顶' : alwaysOnTop ? '取消置顶' : '置顶窗口'}
            aria-pressed={alwaysOnTop}
            disabled={maximized}
            onClick={() => void window.api.toggleAlwaysOnTop()}
            className={[
              'flex h-9 w-11 items-center justify-center transition-colors',
              maximized
                ? 'cursor-default text-[var(--wx-text-tertiary)]'
                : alwaysOnTop
                  ? 'text-[var(--wx-accent)]'
                  : 'text-[var(--wx-icon)] hover:bg-[var(--wx-hover)]'
            ].join(' ')}
          >
            <Icon name="pin" size={17} />
          </button>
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
