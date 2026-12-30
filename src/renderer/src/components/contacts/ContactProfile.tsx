import type { JSX } from 'react'
import { useChatStore } from '../../stores/chat'
import Avatar from '../chat/Avatar'
import Icon from '../Icon'

interface ContactProfileProps {
  userId: string
  onOpenChat: (userId: string) => void
}

const MOMENT_COLORS = [
  ['#f6b73c', '#e07b39'],
  ['#7fb8f5', '#4f7fd0'],
  ['#f28fb5', '#c95d8a'],
  ['#9b51e0', '#6a3ba8'],
  ['#66c2a5', '#2d9c7c'],
  ['#5b8def', '#3a5fbf']
]

/** 按 userId 生成 6 张稳定的 mock 朋友圈缩略图背景 */
function momentBackgrounds(userId: string): string[] {
  let sum = 0
  for (const char of userId) {
    sum += char.codePointAt(0) ?? 0
  }
  return Array.from({ length: 6 }, (_, index) => {
    const [from, to] = MOMENT_COLORS[(sum + index) % MOMENT_COLORS.length]
    return `linear-gradient(135deg, ${from}, ${to})`
  })
}

function InfoRow({ label, value }: { label: string; value: string }): JSX.Element {
  return (
    <div className="flex text-[13px] leading-5">
      <span className="w-24 shrink-0 text-[var(--wx-profile-label)]">{label}</span>
      <span className="min-w-0 flex-1 whitespace-pre-wrap text-[var(--wx-text)]">{value}</span>
    </div>
  )
}

interface ActionButtonProps {
  label: string
  onClick?: () => void
  children: JSX.Element
}

function ActionButton({ label, onClick, children }: ActionButtonProps): JSX.Element {
  return (
    <button
      type="button"
      data-tooltip={label}
      onClick={onClick}
      className={[
        'flex w-14 flex-col items-center gap-2 text-[var(--wx-profile-label)]',
        'transition-colors hover:text-[var(--wx-accent)]'
      ].join(' ')}
    >
      {children}
      <span className="whitespace-nowrap text-xs">{label}</span>
    </button>
  )
}

export default function ContactProfile({ userId, onOpenChat }: ContactProfileProps): JSX.Element {
  const friend = useChatStore((state) => state.friends.find((item) => item.userId === userId))

  if (!friend) {
    return (
      <div
        className={[
          'flex h-full items-center justify-center text-sm',
          'bg-[var(--wx-panel)] text-[var(--wx-text-secondary)]'
        ].join(' ')}
      >
        联系人不存在
      </div>
    )
  }

  const moments = momentBackgrounds(friend.userId)

  return (
    <div className="flex h-full flex-col bg-[var(--wx-panel)]">
      <div className="wx-scroll min-h-0 flex-1 overflow-y-auto">
        <div className="mx-auto w-[312px] pt-14">
          <div className="flex gap-9">
            <Avatar text={friend.avatarText} className="h-[60px] w-[60px] text-xl" />
            <div className="min-w-0 flex-1">
              <div className="flex items-start justify-between gap-2">
                <h2 className="truncate text-base leading-6 text-[var(--wx-text)]">
                  {friend.nickname}
                </h2>
                <button
                  type="button"
                  data-tooltip="更多"
                  aria-label="更多"
                  className={[
                    'flex h-6 w-6 shrink-0 items-center justify-center rounded',
                    'text-[var(--wx-profile-label)] transition-colors hover:bg-[var(--wx-hover)]'
                  ].join(' ')}
                >
                  <Icon name="more" size={16} />
                </button>
              </div>
              <p
                className={[
                  'mt-1 text-[13px] leading-[19px]',
                  'text-[var(--wx-profile-label)]'
                ].join(' ')}
              >
                昵称：{friend.nickname}
              </p>
              <p className="text-[13px] leading-[19px] text-[var(--wx-profile-label)]">
                微信号：{friend.wechatId}
              </p>
              <p className="text-[13px] leading-[19px] text-[var(--wx-profile-label)]">
                地区：{friend.region}
              </p>
            </div>
          </div>

          <div className="mt-6 h-px bg-[var(--wx-list-divider)]" />

          <section className="mt-5">
            <h3 className="text-[13px] leading-5 text-[var(--wx-profile-label)]">朋友资料</h3>
            <div className="mt-3 flex flex-col gap-2">
              <InfoRow label="备注" value={friend.remark || friend.nickname} />
              <InfoRow
                label="标签"
                value={friend.tags.length > 0 ? friend.tags.join('、') : '暂无'}
              />
              <InfoRow label="朋友权限" value={friend.momentsPermission} />
            </div>
          </section>

          <div className="my-5 h-px bg-[var(--wx-list-divider)]" />

          <section className="flex items-start">
            <h3
              className={[
                'w-24 shrink-0 text-[13px] leading-5',
                'text-[var(--wx-profile-label)]'
              ].join(' ')}
            >
              朋友圈
            </h3>
            <div className="flex gap-1">
              {moments.map((background, index) => (
                <span key={index} className="h-8 w-8 rounded-sm" style={{ background }} />
              ))}
            </div>
          </section>

          <div className="my-5 h-px bg-[var(--wx-list-divider)]" />

          <section className="pb-6">
            <h3 className="text-[13px] leading-5 text-[var(--wx-profile-label)]">更多信息</h3>
            <div className="mt-3 flex flex-col gap-2">
              <InfoRow label="个性签名" value={friend.signature || '这个人很懒，什么都没写'} />
              <InfoRow label="来源" value={friend.source} />
              <InfoRow label="添加时间" value={friend.addedAt} />
            </div>
          </section>
        </div>
      </div>

      <div className="shrink-0 pb-6 pt-2">
        <div
          className={[
            'mx-auto flex w-[312px] items-center justify-center gap-10',
            'border-t border-[var(--wx-list-divider)] pt-4'
          ].join(' ')}
        >
          <ActionButton label="发消息" onClick={() => onOpenChat(friend.userId)}>
            <Icon name="send-message" size={20} />
          </ActionButton>
          <ActionButton label="语音聊天">
            <Icon name="voice" size={20} />
          </ActionButton>
          <ActionButton label="视频聊天">
            <Icon name="video" size={20} />
          </ActionButton>
        </div>
      </div>
    </div>
  )
}
