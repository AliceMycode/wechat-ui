import { type JSX, useState } from 'react'
import Icon, { type IconName } from '../components/Icon'
import { useAuthStore } from '../stores/auth'

interface NavItem {
  label: string
  pinnedBottom?: boolean
  icon: IconName
  activeIcon?: IconName
}

const NAV_ITEMS: NavItem[] = [
  { label: '聊天', icon: 'chat', activeIcon: 'chat-active' },
  { label: '通讯录', icon: 'contacts', activeIcon: 'contacts-active' },
  { label: '收藏', icon: 'favorite', activeIcon: 'favorite-active' },
  { label: '朋友圈', icon: 'moments', activeIcon: 'moments-active' },
  { label: '手机', pinnedBottom: true, icon: 'phone' },
  { label: '设置', pinnedBottom: true, icon: 'menu' }
]

export default function Home(): JSX.Element {
  const user = useAuthStore((state) => state.user)
  const logout = useAuthStore((state) => state.logout)
  const [activeNav, setActiveNav] = useState('聊天')

  const nickname = user?.nickname ?? '微信用户'
  const initial = nickname.slice(0, 1)

  return (
    <div className="flex h-full bg-[var(--wx-sidebar)]">
      <nav className={['flex w-16 flex-col items-center gap-2', 'pt-1 pb-4'].join(' ')}>
        <div
          title={nickname}
          className={[
            'mb-2 flex h-9 w-9 items-center justify-center rounded-lg',
            'bg-[var(--wx-accent)] text-sm font-medium text-white'
          ].join(' ')}
        >
          {initial}
        </div>
        {NAV_ITEMS.map((item, index) => {
          const isActive = activeNav === item.label

          return (
            <button
              key={item.label}
              type="button"
              title={item.label}
              aria-label={item.label}
              aria-pressed={item.activeIcon ? isActive : undefined}
              onClick={item.activeIcon ? () => setActiveNav(item.label) : undefined}
              className={[
                'flex h-9 w-9 items-center justify-center rounded-md',
                'transition-colors',
                // 只有底部第一个图标参与 mt-auto，多个 auto 外边距会均分剩余高度
                item.pinnedBottom && !NAV_ITEMS[index - 1]?.pinnedBottom ? 'mt-auto' : '',
                isActive ? 'text-[var(--wx-sidebar-active)]' : 'text-[var(--wx-sidebar-text)]',
                'hover:bg-[var(--wx-sidebar-hover)]'
              ].join(' ')}
            >
              <Icon name={isActive && item.activeIcon ? item.activeIcon : item.icon} size={24} />
            </button>
          )
        })}
      </nav>

      <aside
        className={[
          'mb-1.3 flex w-[260px] shrink-0 flex-col overflow-hidden',
          'rounded-l-md border-[var(--wx-border)] bg-[var(--wx-panel-2)]'
        ].join(' ')}
      >
        <div
          className={[
            'flex h-14 shrink-0 items-center gap-2 border-b border-[var(--wx-border)]',
            'bg-[var(--wx-search-bg)] px-3'
          ].join(' ')}
        >
          <button
            type="button"
            title="智能体"
            aria-label="智能体"
            className={[
              'flex h-7 w-7 shrink-0 items-center justify-center rounded-md',
              'bg-[var(--wx-sidebar-hover)] text-[var(--wx-sidebar-active)]'
            ].join(' ')}
          >
            <Icon name="agent" size={20} />
          </button>
          <div
            className={[
              'flex h-8 flex-1 items-center justify-center gap-1.5 rounded-md',
              'bg-[var(--wx-search-input-bg)] px-3 text-xs text-[var(--wx-icon)]'
            ].join(' ')}
          >
            <Icon name="search" size={17} />
            搜索
          </div>
          <button
            type="button"
            title="新建聊天"
            aria-label="新建聊天"
            className={[
              'flex h-7 w-7 shrink-0 items-center justify-center rounded-md',
              'text-[var(--wx-icon)] transition-colors hover:bg-[var(--wx-sidebar-hover)]'
            ].join(' ')}
          >
            <Icon name="add-radius" size={20} />
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto"></div>
      </aside>

      <main
        className={[
          'mr-1.3 mb-1.3 flex min-w-0 flex-1 flex-col overflow-hidden rounded-r-md',
          'bg-[var(--wx-panel)]'
        ].join(' ')}
      >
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
              'flex items-center gap-1.5 rounded px-3 py-1.5 text-xs text-[var(--wx-text-secondary)]',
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
              'flex h-25 w-25 items-center justify-center rounded-full',
              'text-[var(--wx-logo)]'
            ].join(' ')}
          >
            <Icon name="wechat-logo" size={90} />
          </div>
        </div>
      </main>
    </div>
  )
}
