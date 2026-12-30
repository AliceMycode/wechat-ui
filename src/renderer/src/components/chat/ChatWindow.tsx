import { Fragment, type JSX, useEffect, useRef, useState } from 'react'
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
  const listRef = useRef<HTMLDivElement>(null)
  const stickToBottomRef = useRef(true)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)

  const conversation = conversations.find((item) => item.id === activeId) ?? null
  const messages = activeId ? messagesByConversation[activeId] : undefined
  const messageCount = messages?.length ?? 0
  const loading = Boolean(activeId) && messages === undefined

  // 新消息到达时，如果用户本来就停在底部，就自动滚到底
  useEffect(() => {
    const element = listRef.current
    if (!element || !stickToBottomRef.current) return
    element.scrollTop = element.scrollHeight
  }, [activeId, messageCount])

  // 聊天记录区高度变化（上下拖拽输入框、缩放窗口）时：原本停在底部就贴底；
  // 浏览历史时按高度变化量反向调整 scrollTop，让可视区底部内容跟随输入框顶边移动（被挤压时整体上移）
  useEffect(() => {
    const element = listRef.current
    if (!element) return
    let lastHeight = element.clientHeight
    const observer = new ResizeObserver(() => {
      const nextHeight = element.clientHeight
      const heightDelta = nextHeight - lastHeight
      lastHeight = nextHeight
      if (stickToBottomRef.current) {
        element.scrollTop = element.scrollHeight
      } else if (heightDelta !== 0) {
        element.scrollTop = Math.max(0, element.scrollTop - heightDelta)
      }
    })
    observer.observe(element)
    return () => observer.disconnect()
  }, [conversation?.id])

  const onScroll = (): void => {
    const element = listRef.current
    if (!element) return
    stickToBottomRef.current = element.scrollHeight - element.scrollTop - element.clientHeight < 80
  }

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

      <div
        ref={listRef}
        onScroll={onScroll}
        className="wx-scroll min-h-0 flex-1 overflow-y-auto px-5"
      >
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
