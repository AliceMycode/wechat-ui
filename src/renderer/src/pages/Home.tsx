import {
  type JSX,
  type PointerEvent as ReactPointerEvent,
  useEffect,
  useRef,
  useState
} from 'react'
import ChatWindow from '../components/chat/ChatWindow'
import ConversationList from '../components/chat/ConversationList'
import ContactList from '../components/contacts/ContactList'
import ContactProfile from '../components/contacts/ContactProfile'
import FriendRequestPanel from '../components/contacts/FriendRequestPanel'
import EllipsisText from '../components/EllipsisText'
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

/** 导航栏宽度、侧栏最小宽度、侧栏隐藏时间的阈值、聊天区域最小宽度、侧栏默认宽度（像素） */
const NAV_WIDTH = 60
const SIDEBAR_MIN_WIDTH = 60
const CHAT_MIN_WIDTH = 364
const SIDEBAR_DEFAULT_WIDTH = 260
/** 聊天区域右侧间距（对应 main 的 mr-1.3 = 0.325rem = 5.2px） */
const CHAT_RIGHT_GAP = 5.2
/** 侧栏搜索区按宽度切换布局的断点（像素） */
const SEARCH_ONLY_MAX_WIDTH = 86
const SEARCH_ADD_MAX_WIDTH = 117
const SEARCH_THREE_MAX_WIDTH = 221

type SearchAreaMode = 'search' | 'search-add' | 'three-icons' | 'full'

function getSearchAreaMode(sidebarWidth: number): SearchAreaMode {
  if (sidebarWidth <= SEARCH_ONLY_MAX_WIDTH) return 'search'
  if (sidebarWidth <= SEARCH_ADD_MAX_WIDTH) return 'search-add'
  if (sidebarWidth <= SEARCH_THREE_MAX_WIDTH) return 'three-icons'
  return 'full'
}

interface SidebarIconButtonProps {
  label: string
  children: JSX.Element
}

function SidebarIconButton({ label, children }: SidebarIconButtonProps): JSX.Element {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      className={[
        'flex h-7 w-7 shrink-0 items-center justify-center rounded-lg',
        'text-[var(--wx-icon)] transition-colors hover:bg-[var(--wx-sidebar-hover)]'
      ].join(' ')}
    >
      {children}
    </button>
  )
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
  const [sidebarWidth, setSidebarWidth] = useState(SIDEBAR_DEFAULT_WIDTH)
  const [windowWidth, setWindowWidth] = useState(() => window.innerWidth)
  const sidebarDragRef = useRef<{
    startX: number // 按下位置
    startWidth: number // 按下时侧栏宽度
    maxWindowWidth: number // 本次拖拽中窗口已撑到的最大宽度
    lastWindowWidth: number // 上次通知主进程的宽度
  } | null>(null)

  // 拖动窗口边缘/四角改变窗口宽度时，侧栏在不超过已记录宽度的前提下随可用空间收缩或恢复
  useEffect(() => {
    const onResize = (): void => setWindowWidth(window.innerWidth)
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [])

  // 当前窗口宽度下侧栏实际显示宽度：给聊天区（含右侧间距）留出最小宽度。
  // sidebarWidth 始终保存用户偏好的宽度：窗口压窄时只压缩实际显示宽度，反向拉宽时自动恢复到被压缩前的宽度
  const maxVisibleSidebarWidth = Math.max(
    SIDEBAR_MIN_WIDTH,
    Math.floor(windowWidth - NAV_WIDTH - CHAT_MIN_WIDTH - CHAT_RIGHT_GAP)
  )
  const visibleSidebarWidth = Math.min(sidebarWidth, maxVisibleSidebarWidth)

  // 通讯录侧栏到最小宽度（60px）时切换为紧凑对齐（字母、头像居中）
  const isCompactSidebar = visibleSidebarWidth <= SIDEBAR_MIN_WIDTH
  // 会话列表宽度超过第一档断点（86px）即恢复显示右侧内容，与搜索区断点对齐
  const isConversationCompact = visibleSidebarWidth <= SEARCH_ONLY_MAX_WIDTH
  // 搜索区按侧栏宽度切换显示内容
  const searchAreaMode = getSearchAreaMode(visibleSidebarWidth)

  const onSidebarResizeStart = (event: ReactPointerEvent<HTMLDivElement>): void => {
    // event.button=0代表按下的是左键，1表示按下的是右键
    if (event.button !== 0) return
    // 阻止浏览器对该按下的默认行为（例如开始选中文本、触发图片拖拽、弹出上下文菜单等），避免刚按住拖拽条时界面出现选中或拖拽残影
    event.preventDefault()
    // 本次指针交互的唯一编号，设置的目的是：即使鼠标离开拖拽条甚至是窗口后续事件（pointermove、pointerup）路由到拖拽条
    event.currentTarget.setPointerCapture(event.pointerId)
    // 记录本次拖拽的起点（窗口宽度只增不减，记录本次拖拽内已撑到的最大宽度）
    const startWindowWidth = window.outerWidth
    sidebarDragRef.current = {
      startX: event.clientX,
      startWidth: visibleSidebarWidth,
      maxWindowWidth: startWindowWidth,
      lastWindowWidth: startWindowWidth
    }
  }
  // 1. 侧栏想拖多宽就多宽，如果当前窗口装不下，就把整个窗口往右撑宽，直到顶到屏幕右边缘；
  // 2. 窗口在一次拖拽过程中只增不减：窗口被撑大后，再把侧栏往回拖，窗口不会跟着缩回去，只会让聊天区变宽。
  const onSidebarResizeMove = (event: ReactPointerEvent<HTMLDivElement>): void => {
    const drag = sidebarDragRef.current
    if (!drag) return
    // 按指针位移计算侧栏目标宽度
    const rawWidth = drag.startWidth + event.clientX - drag.startX
    // 保证聊天区域（含右侧间距）不小于最小宽度时，窗口需要的最小宽度
    const requiredWindowWidth = Math.round(NAV_WIDTH + rawWidth + CHAT_MIN_WIDTH + CHAT_RIGHT_GAP)
    // 窗口只能向右扩展到屏幕右边界：可扩展到的最大宽度 = 屏幕可用宽度 - 窗口左边坐标
    const maxWindowWidthByScreen = Math.max(
      drag.maxWindowWidth,
      window.screen.availWidth - window.screenX
    )
    const targetWindowWidth = Math.min(
      maxWindowWidthByScreen,
      Math.max(drag.maxWindowWidth, requiredWindowWidth)
    )
    // 窗口只增不减：反向拖回时保持已经撑开的宽度
    drag.maxWindowWidth = targetWindowWidth
    if (targetWindowWidth !== drag.lastWindowWidth) {
      drag.lastWindowWidth = targetWindowWidth
      void window.api.setWindowWidth(targetWindowWidth)
    }
    // 侧栏在当前窗口内可拖动的最大宽度 = 窗口宽度 - 导航栏 - 聊天区最小宽度 - 右侧间距
    const maxSidebarWidth = Math.max(
      SIDEBAR_MIN_WIDTH,
      Math.floor(targetWindowWidth - NAV_WIDTH - CHAT_MIN_WIDTH - CHAT_RIGHT_GAP)
    )
    const nextSidebarWidth = Math.min(maxSidebarWidth, Math.max(SIDEBAR_MIN_WIDTH, rawWidth))
    setSidebarWidth(nextSidebarWidth)
  }

  const onSidebarResizeEnd = (event: ReactPointerEvent<HTMLDivElement>): void => {
    sidebarDragRef.current = null
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId)
    }
  }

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
      {/*导航栏*/}
      <nav className={['flex w-[60px] flex-col items-center gap-2', 'pt-1 pb-4'].join(' ')}>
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
          <Icon name="logout" size={20} />
        </button>
      </nav>

      <div className="flex min-w-0 flex-1 overflow-hidden">
        {/*侧边栏*/}
        <aside
          style={{ width: visibleSidebarWidth }}
          className={[
            'relative mb-1.3 flex shrink-0 flex-col overflow-hidden',
            'rounded-l-md border-[var(--wx-border)] bg-[var(--wx-panel-2)]'
          ].join(' ')}
        >
          {/* 右边缘拖拽条：按住左右拖动调整会话/好友列表宽度 */}
          <div
            onPointerDown={onSidebarResizeStart}
            onPointerMove={onSidebarResizeMove}
            onPointerUp={onSidebarResizeEnd}
            onPointerCancel={onSidebarResizeEnd}
            className={[
              'absolute inset-y-0 right-0 z-10 w-1',
              'cursor-col-resize select-none'
            ].join(' ')}
          />
          {view === 'contacts' ? (
            /* 通讯录侧栏搜索区只保留搜索，智能体与新建聊天仅在会话列表显示 */
            visibleSidebarWidth <= SIDEBAR_MIN_WIDTH ? (
              <div
                className={[
                  'flex h-12 shrink-0 items-center justify-center',
                  'bg-[var(--wx-search-bg)]'
                ].join(' ')}
              >
                <SidebarIconButton label="搜索">
                  <Icon name="search" size={21} />
                </SidebarIconButton>
              </div>
            ) : (
              <div
                className={[
                  'flex h-12 shrink-0 items-center border-b border-[var(--wx-border)]',
                  'bg-[var(--wx-search-bg)] px-3'
                ].join(' ')}
              >
                <div
                  className={[
                    'flex h-8 min-w-0 flex-1 items-center justify-center gap-1 rounded-md',
                    'bg-[var(--wx-search-input-bg)] px-3 text-xs text-[var(--wx-icon)]'
                  ].join(' ')}
                >
                  <div className="mt-0.5">
                    <Icon name="search" size={17} />
                  </div>
                  <EllipsisText className="min-w-0">搜索</EllipsisText>
                </div>
              </div>
            )
          ) : (
            <>
              {searchAreaMode === 'search' && (
                <div
                  className={[
                    'flex h-12 shrink-0 items-center justify-center',
                    'bg-[var(--wx-search-bg)]'
                  ].join(' ')}
                >
                  <SidebarIconButton label="搜索">
                    <Icon name="search" size={21} />
                  </SidebarIconButton>
                </div>
              )}

              {searchAreaMode === 'search-add' && (
                <div
                  className={[
                    'flex h-12 shrink-0 items-center justify-end gap-1',
                    'border-b border-[var(--wx-border)] bg-[var(--wx-search-bg)] px-2'
                  ].join(' ')}
                >
                  <SidebarIconButton label="搜索">
                    <Icon name="search" size={20} />
                  </SidebarIconButton>
                  <SidebarIconButton label="新建聊天">
                    <Icon name="add-radius" size={20} />
                  </SidebarIconButton>
                </div>
              )}

              {searchAreaMode === 'three-icons' && (
                <div
                  className={[
                    'flex h-12 shrink-0 items-center justify-between gap-1',
                    'border-b border-[var(--wx-border)] bg-[var(--wx-search-bg)] px-2'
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
                  <div className="flex items-center gap-0.5">
                    <SidebarIconButton label="搜索">
                      <Icon name="search" size={20} />
                    </SidebarIconButton>
                    <SidebarIconButton label="新建聊天">
                      <Icon name="add-radius" size={20} />
                    </SidebarIconButton>
                  </div>
                </div>
              )}

              {searchAreaMode === 'full' && (
                <div
                  className={[
                    'flex h-12 shrink-0 items-center gap-2 border-b border-[var(--wx-border)]',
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
                      'flex h-8 min-w-0 flex-1 items-center justify-center gap-1 rounded-md',
                      'bg-[var(--wx-search-input-bg)] px-3 text-xs text-[var(--wx-icon)]'
                    ].join(' ')}
                  >
                    <div className="mt-0.5">
                      <Icon name="search" size={17} />
                    </div>
                    <EllipsisText className="min-w-0">搜索</EllipsisText>
                  </div>
                  <SidebarIconButton label="新建聊天">
                    <Icon name="add-radius" size={20} />
                  </SidebarIconButton>
                </div>
              )}
            </>
          )}
          <div className="flex min-h-0 flex-1 flex-col">
            {view === 'chat' ? (
              <ConversationList compact={isConversationCompact} />
            ) : (
              <ContactList
                compact={isCompactSidebar}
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
        {/*会话区域*/}
        <main
          className={[
            'mr-1.3 mb-1.3 flex min-w-[364px] flex-1 flex-col overflow-hidden',
            'rounded-r-md bg-[var(--wx-panel)]'
          ].join(' ')}
        >
          {view === 'chat' ? (
            // 聊天区域
            <ChatWindow />
          ) : showRequests ? (
            // 好友请求区域
            <FriendRequestPanel onOpenChat={handleOpenChat} />
          ) : selectedFriendId ? (
            // 联系人资料区域
            <ContactProfile userId={selectedFriendId} onOpenChat={handleOpenChat} />
          ) : (
            <ContactsPlaceholder pendingCount={pendingRequests} />
          )}
        </main>
      </div>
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
