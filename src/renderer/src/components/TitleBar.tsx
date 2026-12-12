import { type CSSProperties, type JSX, type ReactNode } from 'react'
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
        danger ? 'hover:bg-[#fa5151] hover:text-white' : 'hover:bg-[var(--wx-hover)]'
      ].join(' ')}
    >
      {children}
    </button>
  )
}

export default function TitleBar(): JSX.Element {
  return (
    <header
      style={dragStyle}
      className={[
        'flex h-9 shrink-0 select-none items-center justify-between',
        'border-b border-[var(--wx-border)] bg-[var(--wx-panel)] pl-4'
      ].join(' ')}
    >
      <span className="text-xs tracking-wide text-[var(--wx-text-secondary)]">微信</span>
      <div className="flex h-full items-center">
        <div style={noDragStyle}>
          <ThemeToggle />
        </div>
        <WindowButton label="最小化" onClick={() => void window.api.minimize()}>
          <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden="true">
            <path d="M1 5h8" stroke="currentColor" strokeWidth="1" />
          </svg>
        </WindowButton>
        <WindowButton label="最大化" onClick={() => void window.api.toggleMaximize()}>
          <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden="true">
            <rect
              x="1"
              y="1"
              width="8"
              height="8"
              fill="none"
              stroke="currentColor"
              strokeWidth="1"
            />
          </svg>
        </WindowButton>
        <WindowButton label="关闭" danger onClick={() => void window.api.close()}>
          <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden="true">
            <path d="M1 1l8 8M9 1L1 9" stroke="currentColor" strokeWidth="1" />
          </svg>
        </WindowButton>
      </div>
    </header>
  )
}
