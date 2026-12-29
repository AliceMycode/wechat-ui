import type { JSX } from 'react'
import Icon from './Icon'

/** 空白面板占位：居中显示微信 Logo（无会话、未选联系人时复用） */
export default function LogoPlaceholder(): JSX.Element {
  return (
    <div className="flex h-full items-center justify-center bg-[var(--wx-panel)]">
      <div
        className={[
          'flex h-25 w-25 items-center justify-center rounded-full',
          'text-[var(--wx-logo)]'
        ].join(' ')}
      >
        <Icon name="wechat-logo" size={90} />
      </div>
    </div>
  )
}
