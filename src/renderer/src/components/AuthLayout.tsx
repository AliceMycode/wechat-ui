import { type JSX, type ReactNode } from 'react'
import Icon from './Icon'

interface AuthLayoutProps {
  title: string
  subtitle: string
  children: ReactNode
}

export default function AuthLayout({ title, subtitle, children }: AuthLayoutProps): JSX.Element {
  return (
    <div className="flex h-full bg-[var(--wx-panel)]">
      <aside
        className={[
          'flex w-[44%] min-w-[300px] flex-col justify-between',
          'bg-[var(--wx-panel-muted)] px-10 py-12'
        ].join(' ')}
      >
        <div>
          <div
            className={[
              'flex h-16 w-16 items-center justify-center rounded-2xl',
              'bg-[var(--wx-accent)] text-white shadow-sm'
            ].join(' ')}
          >
            <Icon name="wechat-logo" size={38} />
          </div>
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
