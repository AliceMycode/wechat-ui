import { Fragment, type JSX, useState } from 'react'
import { useChatScroll } from '../../hooks/useChatScroll'
import { formatMessageTime, shouldShowTimeLabel } from '../../lib/time'
import { useChatStore } from '../../stores/chat'
import Icon from '../Icon'
import LogoPlaceholder from '../LogoPlaceholder'
import MessageBubble from './MessageBubble'
import MessageInput from './MessageInput'

interface HeaderButtonProps {
  label: string
  children: JSX.Element
}

// 1. 不写依赖数组：挂载 + 每次重新渲染后都执行
// useEffect(() => { ... })

// 2. 空数组：只在挂载时执行一次
// useEffect(() => { ... }, [])

// 3. 有依赖数组：挂载时执行一次，之后只有依赖里的值变化时才再执行
// useEffect(() => { ... }, [activeId, messageCount])

function HeaderButton({ label, children }: HeaderButtonProps): JSX.Element {
  return (
    <button
      type="button"
      data-tooltip={label}
      aria-label={label}
      className={[
        'flex h-8 w-8 items-center justify-center rounded-md',
        'text-[var(--wx-icon)] transition-colors hover:bg-[var(--wx-hover)]'
      ].join(' ')}
    >
      {children}
    </button>
  )
}

export default function ChatWindow(): JSX.Element {
  const activeId = useChatStore((state) => state.activeId)
  const conversations = useChatStore((state) => state.conversations)
  const messagesByConversation = useChatStore((state) => state.messages)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)

  const conversation = conversations.find((item) => item.id === activeId) ?? null
  const messages = activeId ? messagesByConversation[activeId] : undefined
  const messageCount = messages?.length ?? 0
  const loading = Boolean(activeId) && messages === undefined
  const loaded = Boolean(activeId) && messages !== undefined
  const { listRef, onScroll, showJumpToLatest, jumpToLatest } = useChatScroll({
    activeId,
    loaded,
    messageCount
  })

  if (!conversation) {
    return <LogoPlaceholder />
  }

  return (
    <div className="flex h-full flex-col bg-[var(--wx-panel)]">
      <header
        className={[
          'flex h-12 shrink-0 items-center justify-between',
          'border-b border-[var(--wx-border)] px-4'
        ].join(' ')}
      >
        <h2 className="truncate text-[15px] font-medium text-[var(--wx-text)]">
          {conversation.title}
        </h2>
        <div className="flex items-center gap-1">
          <HeaderButton label="聊天信息">
            <Icon name="chat-info" size={18} />
          </HeaderButton>
          <HeaderButton label="更多">
            <Icon name="more" size={18} />
          </HeaderButton>
        </div>
      </header>

      <div className="relative min-h-0 flex-1">
        <div ref={listRef} onScroll={onScroll} className="wx-scroll h-full overflow-y-auto px-5">
          {/* 上下内边距放在内层，窗口很矮时消息区可收缩到 0，不挤压输入框 */}
          <div className="py-3">
            {loading && (
              <div className="py-10 text-center text-xs text-[var(--wx-text-secondary)]">
                正在加载消息…
              </div>
            )}

            {!loading && messages && messages.length === 0 && (
              <div className="py-10 text-center text-xs text-[var(--wx-text-secondary)]">
                还没有消息，发一条打个招呼吧
              </div>
            )}

            {messages?.map((message, index) => {
              const previous = index > 0 ? messages[index - 1] : null
              return (
                <Fragment key={message.id}>
                  {shouldShowTimeLabel(previous?.createdAt ?? null, message.createdAt) && (
                    <div className="my-3 text-center text-xs text-[var(--wx-text-secondary)]">
                      {formatMessageTime(message.createdAt)}
                    </div>
                  )}
                  <div className="mb-3">
                    <MessageBubble message={message} onPreviewImage={(url) => setPreviewUrl(url)} />
                  </div>
                </Fragment>
              )
            })}
          </div>
        </div>

        {showJumpToLatest && (
          <button
            type="button"
            onClick={jumpToLatest}
            className={[
              'absolute bottom-4 right-5 flex items-center gap-1 rounded-full px-2 py-1.5 text-xs',
              'border border-[var(--wx-jump-latest-border)] bg-[var(--wx-jump-latest-bg)]',
              'text-[var(--wx-active)] shadow-[var(--wx-jump-latest-shadow)]',
              'transition-colors'
            ].join(' ')}
          >
            <Icon name="chevron-double-up" size={17} className="rotate-180" />
            跳转到最新位置
          </button>
        )}
      </div>

      <MessageInput />

      {previewUrl && (
        <div
          className={[
            'fixed inset-0 z-50 flex items-center justify-center',
            'bg-black/70 p-10'
          ].join(' ')}
          onClick={() => setPreviewUrl(null)}
        >
          <img
            src={previewUrl}
            alt="图片预览"
            className="max-h-full max-w-full rounded-lg object-contain"
          />
        </div>
      )}
    </div>
  )
}
