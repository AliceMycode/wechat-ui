import type { JSX } from 'react'

const AVATAR_COLORS = [
  '#5b8def',
  '#f2994a',
  '#27ae60',
  '#9b51e0',
  '#eb5757',
  '#2d9cdb',
  '#e0a800',
  '#56ccf2'
]

interface AvatarProps {
  text: string
  className?: string
}

/** 根据文字内容取一个稳定的底色，保证同一个人每次颜色一致 */
function colorOf(text: string): string {
  let sum = 0
  for (const char of text) {
    sum += char.codePointAt(0) ?? 0
  }
  return AVATAR_COLORS[sum % AVATAR_COLORS.length]
}

/** 模拟微信头像：圆角方块 + 昵称首字 */
export default function Avatar({ text, className = 'h-10 w-10' }: AvatarProps): JSX.Element {
  const label = text.trim().slice(0, 1) || '?'
  return (
    <div
      style={{ backgroundColor: colorOf(text) }}
      className={[
        'flex shrink-0 select-none items-center justify-center rounded-lg',
        'text-sm font-medium text-white',
        className
      ].join(' ')}
    >
      {label}
    </div>
  )
}
