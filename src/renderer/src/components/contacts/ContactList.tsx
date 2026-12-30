import { Fragment, type JSX, useMemo, useState } from 'react'
import type { Friend } from '../../api/chatTypes'
import { useChatStore } from '../../stores/chat'
import Avatar from '../chat/Avatar'
import EllipsisText from '../EllipsisText'
import Icon from '../Icon'

interface ContactListProps {
  /** 侧栏处于最小宽度（≤60px）：字母、头像居中显示 */
  compact?: boolean
  selectedId: string | null
  onSelect: (userId: string) => void
  onOpenRequests: () => void
}

/** 除联系人外的其他通讯录分组先做成静态折叠项，数量为 mock 占位 */
const COLLAPSED_GROUPS = [
  { label: '群聊', count: 1 },
  { label: '公众号、服务号', count: 20 },
  { label: '企业微信联系人', count: 7 }
]

export default function ContactList({
  compact = false,
  selectedId,
  onSelect,
  onOpenRequests
}: ContactListProps): JSX.Element {
  const friends = useChatStore((state) => state.friends)
  const [contactsExpanded, setContactsExpanded] = useState(true)

  const groups = useMemo(() => {
    const sorted = [...friends].sort((a, b) => (a.letter || '#').localeCompare(b.letter || '#'))
    const result: { letter: string; items: Friend[] }[] = []
    for (const friend of sorted) {
      const letter = friend.letter || '#'
      const last = result[result.length - 1]
      if (last && last.letter === letter) {
        last.items.push(friend)
      } else {
        result.push({ letter, items: [friend] })
      }
    }
    return result
  }, [friends])

  return (
    <div className="wx-scroll min-h-0 flex-1 overflow-y-auto pb-2">
      {compact ? (
        <div className="flex justify-center pb-1 pt-1">
          <button
            type="button"
            data-tooltip="通讯录管理"
            aria-label="通讯录管理"
            onClick={onOpenRequests}
            className={[
              'flex h-8 w-8 items-center justify-center rounded-lg',
              'text-[var(--wx-icon)]',
              'transition-colors hover:bg-[var(--wx-hover)]'
            ].join(' ')}
          >
            <Icon name="contacts-admin" size={20} />
          </button>
        </div>
      ) : (
        <div className="px-3 pb-1 pt-2">
          <button
            type="button"
            onClick={onOpenRequests}
            className={[
              'flex h-9 w-full items-center justify-center gap-2 rounded-lg px-2',
              'bg-[var(--wx-search-input-bg)] text-sm text-[var(--wx-text)]',
              'transition-colors hover:bg-[var(--wx-hover)]'
            ].join(' ')}
          >
            <span className="shrink-0 text-[var(--wx-icon)]">
              <Icon name="contacts-admin" size={20} />
            </span>
            <EllipsisText className="min-w-0">通讯录管理</EllipsisText>
          </button>
        </div>
      )}

      {/* 折叠分组没有展开内容，不吸顶，随列表正常滚动 */}
      {COLLAPSED_GROUPS.map((group) => (
        <div
          key={group.label}
          className={[
            'flex h-9 items-center gap-1.5 text-sm text-[var(--wx-text)]',
            compact ? 'px-2' : 'pl-3 pr-4'
          ].join(' ')}
        >
          <EllipsisText showEllipsis className="min-w-0 flex-1">
            {compact ? (
              '...'
            ) : (
              <>
                {group.label}
                <span className="ml-1 shrink-0 text-xs text-[var(--wx-text-secondary)]">
                  {group.count}
                </span>
              </>
            )}
          </EllipsisText>
          <span className="shrink-0 text-[var(--wx-text-secondary)]">
            <Icon name="chevron-right" size={20} />
          </span>
        </div>
      ))}

      {/* 联系人展开时标题吸顶在滚动区顶部，字母分组标签吸顶在其下方（top-9）并依次顶替 */}
      <button
        type="button"
        onClick={() => setContactsExpanded((value) => !value)}
        className={[
          'flex h-9 w-full items-center gap- 1.5 text-left text-sm text-[var(--wx-text)]',
          compact ? 'px-2' : 'pl-3 pr-4',
          contactsExpanded ? 'sticky top-0 z-20 bg-[var(--wx-panel-2)]' : ''
        ].join(' ')}
      >
        <EllipsisText showEllipsis className="min-w-0 flex-1">
          {compact ? (
            '...'
          ) : (
            <>
              联系人
              <span className="ml-1 shrink-0 text-xs text-[var(--wx-text-secondary)]">
                {friends.length}
              </span>
            </>
          )}
        </EllipsisText>

        <span className="shrink-0 text-[var(--wx-text-secondary)]">
          <Icon
            name="chevron-right"
            size={20}
            className={['transition-transform', contactsExpanded ? 'rotate-90' : ''].join(' ')}
          />
        </span>
      </button>

      {contactsExpanded &&
        groups.map((group) => (
          <Fragment key={group.letter}>
            <div
              className={[
                'sticky top-9 z-10 bg-[var(--wx-panel-2)]',
                'text-xs leading-4 text-[var(--wx-text)]',
                compact ? 'flex h-7 items-center justify-center' : 'pb-1 pl-3 pt-2'
              ].join(' ')}
            >
              {/* 透明度只作用于文字，背景保持不透明，吸顶时遮挡下方滚过的联系人 */}
              <span className="opacity-80">{group.letter}</span>
            </div>
            {group.items.map((friend, index) => {
              const active = friend.userId === selectedId
              const isLastInGroup = index === group.items.length - 1
              return (
                <button
                  key={friend.userId}
                  type="button"
                  onClick={() => onSelect(friend.userId)}
                  className={[
                    'relative flex h-[54px] w-full items-center text-left transition-colors',
                    compact ? 'justify-center px-0' : 'gap-2.5 px-3',
                    active ? 'bg-[var(--wx-active)]' : 'hover:bg-[var(--wx-hover)]'
                  ].join(' ')}
                >
                  <Avatar text={friend.avatarText} className="h-8 w-8" />
                  {!compact && (
                    <EllipsisText
                      className={[
                        'min-w-0 flex-1 text-sm',
                        active ? 'text-white' : 'text-[var(--wx-text)]'
                      ].join(' ')}
                    >
                      {friend.nickname}
                    </EllipsisText>
                  )}
                  {/* 组内好友线从头像右侧（px-3 + 头像 32 + gap 10 = 54px）开始；整组最后一个好友从头像左侧（12px）开始以区分分组，右侧统一留 12px；紧凑模式左右各留 12px */}
                  <span
                    aria-hidden="true"
                    className={[
                      'pointer-events-none absolute bottom-0 h-px bg-[var(--wx-list-divider)]',
                      compact || isLastInGroup ? 'left-3 right-3' : 'left-[54px] right-3'
                    ].join(' ')}
                  />
                </button>
              )
            })}
          </Fragment>
        ))}
    </div>
  )
}
