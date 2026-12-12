import { type JSX, type ReactNode } from 'react'
import { useAuthStore } from '../stores/auth'

interface NavItem {
  label: string
  active?: boolean
  icon: ReactNode
}

const NAV_ITEMS: NavItem[] = [
  {
    label: '聊天',
    active: true,
    icon: (
      <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">
        <path
          d="M4 5.5h16v11H9l-5 4v-15z"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
      </svg>
    )
  },
  {
    label: '通讯录',
    icon: (
      <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">
        <circle cx="12" cy="8" r="3.5" fill="none" stroke="currentColor" strokeWidth="1.6" />
        <path
          d="M5 20c0-3.6 3.1-6 7-6s7 2.4 7 6"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
        />
      </svg>
    )
  },
  {
    label: '朋友圈',
    icon: (
      <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">
        <circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" strokeWidth="1.6" />
        <path
          d="M12 3.5l2.4 6.1L20.5 12l-6.1 2.4L12 20.5l-2.4-6.1L3.5 12l6.1-2.4z"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.2"
        />
      </svg>
    )
  },
  {
    label: '设置',
    icon: (
      <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">
        <circle cx="12" cy="12" r="3" fill="none" stroke="currentColor" strokeWidth="1.6" />
        <path
          d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M18.4 5.6L17 7M7 17l-1.4 1.4"
          stroke="currentColor"
          strokeWidth="1.6"
        />
      </svg>
    )
  }
]

export default function Home(): JSX.Element {
  const user = useAuthStore((state) => state.user)
  const logout = useAuthStore((state) => state.logout)

  const nickname = user?.nickname ?? '微信用户'
  const initial = nickname.slice(0, 1)

  return (
    <div className="flex h-full">
      <nav
        className={[
          'flex w-[56px] flex-col items-center gap-1',
          'bg-[var(--wx-sidebar)] py-4'
        ].join(' ')}
      >
        <div
          title={nickname}
          className={[
            'mb-4 flex h-9 w-9 items-center justify-center rounded-md',
            'bg-[#07c160] text-sm font-medium text-white'
          ].join(' ')}
        >
          {initial}
        </div>
        {NAV_ITEMS.map((item) => (
          <button
            key={item.label}
            type="button"
            title={item.label}
            aria-label={item.label}
            className={[
              'flex h-10 w-10 items-center justify-center rounded-md',
              'transition-colors',
              item.active
                ? 'text-[#07c160]'
                : 'text-[#9a9a9a] hover:bg-[var(--wx-sidebar-hover)] hover:text-white'
            ].join(' ')}
          >
            {item.icon}
          </button>
        ))}
      </nav>

      <aside
        className={[
          'flex w-[260px] shrink-0 flex-col border-r',
          'border-[var(--wx-border)] bg-[var(--wx-panel-2)]'
        ].join(' ')}
      >
        <div className="p-3">
          <div
            className={[
              'flex h-8 items-center rounded-md bg-[var(--wx-input-bg)]',
              'px-3 text-xs text-[var(--wx-text-tertiary)]'
            ].join(' ')}
          >
            搜索
          </div>
        </div>
        <div
          className={[
            'flex flex-1 flex-col items-center justify-center gap-2 px-6',
            'text-center'
          ].join(' ')}
        >
          <span className="text-sm text-[var(--wx-text-secondary)]">暂无会话</span>
          <span className="text-xs text-[var(--wx-text-tertiary)]">
            好友与会话功能将在后续版本接入
          </span>
        </div>
      </aside>

      <main className="flex min-w-0 flex-1 flex-col bg-[var(--wx-panel)]">
        <header
          className={[
            'flex h-14 items-center justify-between border-b',
            'border-[var(--wx-border)] px-6'
          ].join(' ')}
        >
          <span className="truncate text-sm">你好，{nickname}</span>
          <button
            type="button"
            onClick={() => void logout()}
            className={[
              'rounded px-3 py-1.5 text-xs text-[var(--wx-text-secondary)]',
              'hover:bg-[var(--wx-hover)] hover:text-[var(--wx-text)]'
            ].join(' ')}
          >
            退出登录
          </button>
        </header>
        <div
          className={[
            'flex flex-1 flex-col items-center justify-center gap-3',
            'text-center'
          ].join(' ')}
        >
          <div
            className={[
              'flex h-16 w-16 items-center justify-center rounded-full',
              'bg-[var(--wx-panel-2)] text-[var(--wx-text-tertiary)]'
            ].join(' ')}
          >
            <svg width="30" height="30" viewBox="0 0 24 24" aria-hidden="true">
              <path
                d="M4 5.5h16v11H9l-5 4v-15z"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinejoin="round"
              />
            </svg>
          </div>
          <p className="text-sm text-[var(--wx-text-secondary)]">登录成功，聊天功能即将上线</p>
          {user && <p className="text-xs text-[var(--wx-text-tertiary)]">用户 ID：{user.userId}</p>}
        </div>
      </main>
    </div>
  )
}
