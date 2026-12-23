import { Fragment, type JSX, useMemo, useState } from 'react'
import type { Friend } from '../../api/chatTypes'
import { useChatStore } from '../../stores/chat'
import Avatar from '../chat/Avatar'

interface ContactListProps {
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

function ChevronIcon({ expanded }: { expanded: boolean }): JSX.Element {
  return (
    <svg
      width="12"
      height="12"
      viewBox="0 0 24 24"
      aria-hidden="true"
      className={['transition-transform', expanded ? 'rotate-90' : ''].join(' ')}
    >
      <path
        d="M9 5.5l6.5 6.5L9 18.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

export default function ContactList({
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
      <div className="px-3 pb-1 pt-2">
        <button
          type="button"
          onClick={onOpenRequests}
          className={[
            'flex h-9 w-full items-center justify-center gap-2 rounded-lg',
            'bg-[var(--wx-search-input-bg)] text-sm text-[var(--wx-text)]',
            'transition-colors hover:bg-[var(--wx-hover)]'
          ].join(' ')}
        >
          <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
            <circle cx="9" cy="8" r="3" fill="none" stroke="currentColor" strokeWidth="1.5" />
            <path
              d="M3.5 19c0-3 2.5-5 5.5-5s5.5 2 5.5 5"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
            />
            <path
              d="M15.5 5.8a2.8 2.8 0 0 1 0 5.4M17.5 14.5c1.8.7 3 2.4 3 4.5"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
            />
          </svg>
          通讯录管理
        </button>
      </div>

      {COLLAPSED_GROUPS.map((group) => (
        <div
          key={group.label}
          className={[
            'flex h-9 items-center gap-1.5 pl-5 pr-4',
            'text-sm text-[var(--wx-text)]'
          ].join(' ')}
        >
          <span className="text-[var(--wx-text-secondary)]">
            <ChevronIcon expanded={false} />
          </span>
          <span className="flex-1">{group.label}</span>
          <span className="text-xs text-[var(--wx-text-secondary)]">{group.count}</span>
        </div>
      ))}

      <button
        type="button"
        onClick={() => setContactsExpanded((value) => !value)}
        className={[
          'flex h-9 w-full items-center gap-1.5 pl-5 pr-4 text-left',
          'text-sm text-[var(--wx-text)]'
        ].join(' ')}
      >
        <span className="text-[var(--wx-text-secondary)]">
          <ChevronIcon expanded={contactsExpanded} />
        </span>
        <span className="flex-1">联系人</span>
        <span className="text-xs text-[var(--wx-text-secondary)]">{friends.length}</span>
      </button>

      {contactsExpanded &&
        groups.map((group) => (
          <Fragment key={group.letter}>
            <div
              className={[
                'pl-9 pb-1 pt-2 text-xs leading-4 text-[var(--wx-text)]',
                'opacity-80'
              ].join(' ')}
            >
              {group.letter}
            </div>
            {group.items.map((friend) => {
              const active = friend.userId === selectedId
              return (
                <button
                  key={friend.userId}
                  type="button"
                  onClick={() => onSelect(friend.userId)}
                  className={[
                    'flex h-[54px] w-full items-center gap-2.5 pl-9 pr-3 text-left',
                    'transition-colors',
                    active ? 'bg-[var(--wx-active)]' : 'hover:bg-[var(--wx-hover)]'
                  ].join(' ')}
                >
                  <Avatar text={friend.avatarText} className="h-8 w-8" />
                  <span
                    className={[
                      'truncate text-sm',
                      active ? 'text-white' : 'text-[var(--wx-text)]'
                    ].join(' ')}
                  >
                    {friend.nickname}
                  </span>
                </button>
              )
            })}
          </Fragment>
        ))}
    </div>
  )
}
