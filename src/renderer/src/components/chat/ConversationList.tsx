import type { JSX } from 'react'
import { formatConversationTime } from '../../lib/time'
import { useChatStore } from '../../stores/chat'
import Avatar from './Avatar'

export default function ConversationList(): JSX.Element {
  const conversations = useChatStore((state) => state.conversations)
  const activeId = useChatStore((state) => state.activeId)
  const setActive = useChatStore((state) => state.setActive)

  if (conversations.length === 0) {
    return (
      <div
        className={[
          'flex flex-1 flex-col items-center justify-center gap-2 px-6',
          'text-center'
        ].join(' ')}
      >
        <span className="text-sm text-[var(--wx-text-secondary)]">暂无会话</span>
        <span className="text-xs text-[var(--wx-text-tertiary)]">去通讯录找好友聊两句吧</span>
      </div>
    )
  }

  return (
    <div className="wx-scroll min-h-0 flex-1 overflow-y-auto">
      {conversations.map((conversation) => {
        const active = conversation.id === activeId
        const preview = conversation.draft
          ? `[草稿] ${conversation.draft}`
          : conversation.lastMessage || '暂无消息'

        return (
          <button
            key={conversation.id}
            type="button"
            onClick={() => void setActive(conversation.id)}
            className={[
              'relative flex w-full items-center gap-2.5 px-3 py-3 text-left',
              'transition-colors',
              active ? 'bg-[var(--wx-active)]' : 'hover:bg-[var(--wx-hover)]'
            ].join(' ')}
          >
            <div className="relative shrink-0">
              <Avatar text={conversation.avatarText} className="h-10 w-10" />
              {conversation.unreadCount > 0 && (
                <span
                  className={[
                    'absolute -right-1.5 -top-1.5 flex h-[18px] min-w-[18px]',
                    'items-center justify-center rounded-full bg-[var(--wx-danger)] px-1',
                    'text-[11px] leading-none text-white'
                  ].join(' ')}
                >
                  <span className="block -translate-y-px">
                    {conversation.unreadCount > 99 ? '99+' : conversation.unreadCount}
                  </span>
                </span>
              )}
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-baseline justify-between gap-2">
                <span
                  className={[
                    'truncate text-[15px] leading-5',
                    active ? 'text-white' : 'text-[var(--wx-text)]'
                  ].join(' ')}
                >
                  {conversation.title}
                </span>
                <span
                  className={[
                    'shrink-0 text-[11px]',
                    active ? 'text-white/80' : 'text-[var(--wx-text-tertiary)]'
                  ].join(' ')}
                >
                  {formatConversationTime(conversation.lastMessageTime)}
                </span>
              </div>
              <p
                className={[
                  'mt-1 truncate text-[13px] leading-4',
                  active ? 'text-white/85' : 'text-[var(--wx-text-secondary)]'
                ].join(' ')}
              >
                {preview}
              </p>
            </div>
            {/* 分隔线从头像右侧（px-3 + 头像 40 + gap 10）开始，与微信一致 */}
            <span
              aria-hidden="true"
              className={[
                'pointer-events-none absolute bottom-0 left-[62px] right-0',
                'h-px bg-[var(--wx-list-divider)]'
              ].join(' ')}
            />
          </button>
        )
      })}
    </div>
  )
}
