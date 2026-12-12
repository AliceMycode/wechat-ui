import { type JSX, type ReactNode } from 'react'

interface AuthLayoutProps {
  title: string
  subtitle: string
  children: ReactNode
}

function WeChatLogo(): JSX.Element {
  return (
    <div
      className={[
        'flex h-16 w-16 items-center justify-center rounded-2xl',
        'bg-[#07c160] shadow-sm'
      ].join(' ')}
    >
      <svg width="38" height="38" viewBox="0 0 38 38" aria-hidden="true">
        <ellipse cx="15.5" cy="15" rx="11" ry="9" fill="#ffffff" />
        <ellipse cx="24.5" cy="23.5" rx="9.5" ry="8" fill="#ffffff" opacity="0.92" />
        <circle cx="11.5" cy="13" r="1.6" fill="#07c160" />
        <circle cx="19" cy="13" r="1.6" fill="#07c160" />
        <circle cx="21" cy="21.5" r="1.4" fill="#07c160" />
        <circle cx="27.5" cy="21.5" r="1.4" fill="#07c160" />
      </svg>
    </div>
  )
}

export default function AuthLayout({ title, subtitle, children }: AuthLayoutProps): JSX.Element {
  return (
    <div className="flex h-full">
      <aside
        className={[
          'flex w-[44%] min-w-[300px] flex-col justify-between',
          'bg-[var(--wx-panel-2)] px-10 py-12'
        ].join(' ')}
      >
        <div>
          <WeChatLogo />
          <h1 className="mt-6 text-2xl font-semibold tracking-wide">微信</h1>
          <p className="mt-2 text-sm leading-6 text-[var(--wx-text-secondary)]">一个生活方式</p>
        </div>
        <p className="text-xs text-[var(--wx-text-tertiary)]">Electron · React · WeUI</p>
      </aside>
      <section className="flex flex-1 items-center justify-center px-8">
        <div className="w-full max-w-[320px]">
          <h2 className="text-xl font-semibold">{title}</h2>
          <p className="mb-6 mt-1 text-xs text-[var(--wx-text-secondary)]">{subtitle}</p>
          {children}
        </div>
      </section>
    </div>
  )
}
