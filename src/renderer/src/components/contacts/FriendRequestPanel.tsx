import type { JSX } from 'react'
import { formatConversationTime } from '../../lib/time'
import { useChatStore } from '../../stores/chat'
import Avatar from '../chat/Avatar'

interface FriendRequestPanelProps {
  onOpenChat: (userId: string) => void
}

export default function FriendRequestPanel({ onOpenChat }: FriendRequestPanelProps): JSX.Element {
  const requests = useChatStore((state) => state.requests)
  const handleRequest = useChatStore((state) => state.handleRequest)

  const pendingCount = requests.filter((item) => item.status === 'pending').length

  return (
    <div className="flex h-full flex-col bg-[var(--wx-panel)]">
      <header
        className={[
          'flex h-14 shrink-0 items-center justify-between',
          'border-b border-[var(--wx-border)] px-4'
        ].join(' ')}
      >
        <h2 className="text-[15px] font-medium text-[var(--wx-text)]">新的朋友</h2>
        <span className="text-xs text-[var(--wx-text-secondary)]">
          {pendingCount > 0 ? `${pendingCount} 条待处理` : '暂无待处理申请'}
        </span>
      </header>

      <div className="wx-scroll min-h-0 flex-1 overflow-y-auto">
        {requests.length === 0 && (
          <p className="py-12 text-center text-xs text-[var(--wx-text-secondary)]">暂无好友申请</p>
        )}

        {requests.map((request) => (
          <div
            key={request.id}
            className={[
              'flex items-center gap-3 border-b border-[var(--wx-list-divider)]',
              'px-4 py-3'
            ].join(' ')}
          >
            <Avatar text={request.avatarText} className="h-10 w-10" />
            <div className="min-w-0 flex-1">
              <div className="flex items-baseline justify-between gap-2">
                <span className="truncate text-sm text-[var(--wx-text)]">{request.nickname}</span>
                <span className="shrink-0 text-xs text-[var(--wx-text-tertiary)]">
                  {formatConversationTime(request.createdAt)}
                </span>
              </div>
              <p className="mt-0.5 truncate text-xs text-[var(--wx-text-secondary)]">
                {request.message}
              </p>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              {request.status === 'pending' ? (
                <>
                  <button
                    type="button"
                    onClick={() => void handleRequest(request.id, false)}
                    className={[
                      'rounded-md px-3 py-1.5 text-xs transition-colors',
                      'bg-[var(--wx-input-bg)] text-[var(--wx-text)] hover:bg-[var(--wx-hover)]'
                    ].join(' ')}
                  >
                    拒绝
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleRequest(request.id, true)}
                    className={[
                      'rounded-md bg-[var(--wx-accent)] px-3 py-1.5 text-xs text-white',
                      'transition-colors hover:bg-[var(--wx-accent-hover)]'
                    ].join(' ')}
                  >
                    接受
                  </button>
                </>
              ) : null}

              {request.status === 'accepted' ? (
                <button
                  type="button"
                  onClick={() => onOpenChat(request.fromUserId)}
                  className={[
                    'rounded-md px-3 py-1.5 text-xs transition-colors',
                    'bg-[var(--wx-input-bg)] text-[var(--wx-text)] hover:bg-[var(--wx-hover)]'
                  ].join(' ')}
                >
                  发消息
                </button>
              ) : null}

              {request.status === 'rejected' ? (
                <span className="text-xs text-[var(--wx-text-tertiary)]">已拒绝</span>
              ) : null}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
