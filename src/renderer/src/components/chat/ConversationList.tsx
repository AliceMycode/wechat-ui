import type { JSX } from 'react'
import { formatConversationTime } from '../../lib/time'
import { useChatStore } from '../../stores/chat'
import EllipsisText from '../EllipsisText'
import Avatar from './Avatar'

interface ConversationListProps {
  /** 侧栏很窄时使用简化空状态文案 */
  compact?: boolean
}

export default function ConversationList({ compact = false }: ConversationListProps): JSX.Element {
  const conversations = useChatStore((state) => state.conversations)
  const activeId = useChatStore((state) => state.activeId)
  const setActive = useChatStore((state) => state.setActive)

  if (conversations.length === 0) {
    if (compact) {
      return (
        <div className="flex flex-1 items-center justify-center">
          <span className="text-xs text-[var(--wx-text-secondary)]">暂无</span>
        </div>
      )
    }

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
              'relative flex h-16 w-full items-center gap-2.5 px-3 text-left transition-colors',
              active ? 'bg-[var(--wx-active)]' : 'hover:bg-[var(--wx-hover)]'
            ].join(' ')}
          >
            <div className="relative shrink-0">
              <Avatar text={conversation.avatarText} className="h-9 w-9" />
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
            {/* 窄宽度下内容区自然收缩并截断显示省略号，头像位置保持不变 */}
            <div className="min-w-0 flex-1 overflow-hidden">
              {/* 固定行高并垂直居中：标题/时间被隐藏时另一个元素位置不变，不抖动 */}
              <div className="flex h-5 items-center justify-between gap-2">
                <EllipsisText
                  showEllipsis={false}
                  keepMinWidth
                  reserveSpace
                  className={[
                    'min-w-0 flex-[1_1000_auto] text-[15px] leading-5',
                    active ? 'text-white' : 'text-[var(--wx-text)]'
                  ].join(' ')}
                >
                  {conversation.title}
                </EllipsisText>
                <EllipsisText
                  showEllipsis={false}
                  reserveSpace
                  className={[
                    'ml-auto min-w-0 text-[11px]',
                    active ? 'text-white/80' : 'text-[var(--wx-text-tertiary)]'
                  ].join(' ')}
                >
                  {formatConversationTime(conversation.lastMessageTime)}
                </EllipsisText>
              </div>
              <EllipsisText
                showEllipsis={false}
                className={[
                  'mt-1 block text-[13px] leading-4',
                  active ? 'text-white/85' : 'text-[var(--wx-text-secondary)]'
                ].join(' ')}
              >
                {preview}
              </EllipsisText>
            </div>
            {/* 分隔线从头像右侧（px-3 + 头像 40 + gap 10）开始，右侧留出 12px，与微信一致 */}
            <span
              aria-hidden="true"
              className={[
                'pointer-events-none absolute bottom-0 left-[62px] right-3',
                'h-px bg-[var(--wx-list-divider)]'
              ].join(' ')}
            />
          </button>
        )
      })}
    </div>
  )
}
