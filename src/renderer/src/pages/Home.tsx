import { type JSX, useEffect, useState } from 'react'
import ChatWindow from '../components/chat/ChatWindow'
import ConversationList from '../components/chat/ConversationList'
import ContactList from '../components/contacts/ContactList'
import ContactProfile from '../components/contacts/ContactProfile'
import FriendRequestPanel from '../components/contacts/FriendRequestPanel'
import Icon, { type IconName } from '../components/Icon'
import { useAuthStore } from '../stores/auth'
import { useChatStore } from '../stores/chat'

type View = 'chat' | 'contacts'

interface NavItem {
  id: number
  label: string
  view?: View
  pinnedBottom?: boolean
  icon: IconName
  activeIcon?: IconName
}

const NAV_ITEMS: NavItem[] = [
  { id: 1, label: '聊天', view: 'chat', icon: 'chat', activeIcon: 'chat-active' },
  { id: 2, label: '通讯录', view: 'contacts', icon: 'contacts', activeIcon: 'contacts-active' },
  { id: 3, label: '收藏', icon: 'favorite', activeIcon: 'favorite-active' },
  { id: 4, label: '朋友圈', icon: 'moments', activeIcon: 'moments-active' },
  { id: 5, label: '手机', pinnedBottom: true, icon: 'phone' },
  { id: 6, label: '设置', pinnedBottom: true, icon: 'menu' }
]

export default function Home(): JSX.Element {
  const user = useAuthStore((state) => state.user)
  const logout = useAuthStore((state) => state.logout)
  const init = useChatStore((state) => state.init)
  const reset = useChatStore((state) => state.reset)
  const conversations = useChatStore((state) => state.conversations)
  const requests = useChatStore((state) => state.requests)
  const openChatWithFriend = useChatStore((state) => state.openChatWithFriend)

  const [activeNav, setActiveNav] = useState(1)
  const [view, setView] = useState<View>('chat')
  const [showRequests, setShowRequests] = useState(false)
  const [selectedFriendId, setSelectedFriendId] = useState<string | null>(null)

  // 登录后初始化聊天模块；组件卸载（如退出登录）时清理，避免串号
  useEffect(() => {
    if (user) void init({ userId: user.userId, nickname: user.nickname })
  }, [user, init])

  useEffect(
    () => () => {
      reset()
    },
    [reset]
  )

  const nickname = user?.nickname ?? '微信用户'
  const initial = nickname.slice(0, 1)
  const unreadTotal = conversations.reduce((sum, item) => sum + item.unreadCount, 0)
  const pendingRequests = requests.filter((item) => item.status === 'pending').length

  const handleOpenChat = (userId: string): void => {
    setActiveNav(1)
    setView('chat')
    setShowRequests(false)
    void openChatWithFriend(userId)
  }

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
          const isActive = activeNav === item.id

          return (
            <button
              key={item.id}
              type="button"
              title={item.label}
              aria-label={item.label}
              aria-pressed={item.activeIcon ? isActive : undefined}
              onClick={
                item.activeIcon
                  ? () => {
                      setActiveNav(item.id)
                      if (item.view) {
                        setView(item.view)
                        setShowRequests(false)
                      }
                    }
                  : undefined
              }
              className={[
                'flex h-9 w-9 items-center justify-center rounded-md',
                'transition-colors',
                // 只有底部第一个图标参与 mt-auto，多个 auto 外边距会均分剩余高度
                item.pinnedBottom && !NAV_ITEMS[index - 1]?.pinnedBottom ? 'mt-auto' : '',
                isActive ? 'text-[var(--wx-sidebar-active)]' : 'text-[var(--wx-sidebar-text)]',
                'hover:bg-[var(--wx-sidebar-hover)]'
              ].join(' ')}
            >
              <span className="relative">
                <Icon name={isActive && item.activeIcon ? item.activeIcon : item.icon} size={24} />
                {item.view === 'chat' && unreadTotal > 0 && (
                  <span
                    className={[
                      'absolute -right-2 -top-1.5 flex h-[18px] min-w-[18px]',
                      'items-center justify-center rounded-full bg-[var(--wx-danger)] px-1',
                      'text-[11px] leading-none text-white'
                    ].join(' ')}
                  >
                    <span className="block -translate-y-px">
                      {unreadTotal > 99 ? '99+' : unreadTotal}
                    </span>
                  </span>
                )}
              </span>
            </button>
          )
        })}
        <button
          type="button"
          title="退出登录"
          aria-label="退出登录"
          onClick={() => void logout()}
          className={[
            'flex h-9 w-9 items-center justify-center rounded-md',
            'text-[var(--wx-sidebar-text)] transition-colors',
            'hover:bg-[var(--wx-sidebar-hover)]'
          ].join(' ')}
        >
          <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
            <path
              d="M12 3.5v8"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
            />
            <path
              d="M6.4 6.9a7.5 7.5 0 1 0 11.2 0"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
            />
          </svg>
        </button>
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
        <div className="flex min-h-0 flex-1 flex-col">
          {view === 'chat' ? (
            <ConversationList />
          ) : (
            <ContactList
              selectedId={selectedFriendId}
              onSelect={(userId) => {
                setSelectedFriendId(userId)
                setShowRequests(false)
              }}
              onOpenRequests={() => setShowRequests(true)}
            />
          )}
        </div>
      </aside>

      <main
        className={[
          'mr-1.3 mb-1.3 flex min-w-0 flex-1 flex-col overflow-hidden rounded-r-md',
          'bg-[var(--wx-panel)]'
        ].join(' ')}
      >
        {view === 'chat' ? (
          <ChatWindow />
        ) : showRequests ? (
          <FriendRequestPanel onOpenChat={handleOpenChat} />
        ) : selectedFriendId ? (
          <ContactProfile userId={selectedFriendId} onOpenChat={handleOpenChat} />
        ) : (
          <ContactsPlaceholder pendingCount={pendingRequests} />
        )}
      </main>
    </div>
  )
}

function ContactsPlaceholder({ pendingCount }: { pendingCount: number }): JSX.Element {
  return (
    <div
      className={[
        'flex h-full flex-col items-center justify-center gap-3',
        'bg-[var(--wx-panel)] text-center'
      ].join(' ')}
    >
      <div
        className={[
          'flex h-16 w-16 items-center justify-center rounded-full',
          'bg-[var(--wx-panel-2)] text-[var(--wx-text-tertiary)]'
        ].join(' ')}
      >
        <Icon name="contacts" size={30} />
      </div>
      <p className="text-sm text-[var(--wx-text-secondary)]">选择联系人查看资料或发消息</p>
      <p className="text-xs text-[var(--wx-text-tertiary)]">
        {pendingCount > 0 ? `还有 ${pendingCount} 条好友申请待处理` : '暂无待处理的好友申请'}
      </p>
    </div>
  )
}
