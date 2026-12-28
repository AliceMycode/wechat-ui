import type { ComponentType, JSX, SVGProps } from 'react'
import addRadius from '../assets/icons/add-radius.svg?react'
import agent from '../assets/icons/agent.svg?react'
import chat from '../assets/icons/chat.svg?react'
import chatActive from '../assets/icons/chat-active.svg?react'
import chatHistory from '../assets/icons/chat-history.svg?react'
import chatInfo from '../assets/icons/chat-info.svg?react'
import chevronRight from '../assets/icons/chevron-right.svg?react'
import close from '../assets/icons/close.svg?react'
import contacts from '../assets/icons/contacts.svg?react'
import contactsActive from '../assets/icons/contacts-active.svg?react'
import contactsAdmin from '../assets/icons/contacts-admin.svg?react'
import emoji from '../assets/icons/emoji.svg?react'
import favorite from '../assets/icons/favorite.svg?react'
import favoriteActive from '../assets/icons/favorite-active.svg?react'
import file from '../assets/icons/file.svg?react'
import image from '../assets/icons/image.svg?react'
import logout from '../assets/icons/logout.svg?react'
import maximize from '../assets/icons/maximize.svg?react'
import menu from '../assets/icons/menu.svg?react'
import minimize from '../assets/icons/minimize.svg?react'
import moments from '../assets/icons/moments.svg?react'
import momentsActive from '../assets/icons/moments-active.svg?react'
import monitor from '../assets/icons/monitor.svg?react'
import moon from '../assets/icons/moon.svg?react'
import more from '../assets/icons/more.svg?react'
import phone from '../assets/icons/phone.svg?react'
import restore from '../assets/icons/restore.svg?react'
import search from '../assets/icons/search.svg?react'
import sendMessage from '../assets/icons/send-message.svg?react'
import sun from '../assets/icons/sun.svg?react'
import video from '../assets/icons/video.svg?react'
import voice from '../assets/icons/voice.svg?react'
import wechatLogo from '../assets/icons/wechat-logo.svg?react'

// 图标名与 assets/icons/<name>.svg 一一对应；新增图标只需放入 svg 并在此登记
const ICONS = {
  'add-radius': addRadius,
  agent,
  chat,
  'chat-active': chatActive,
  'chat-history': chatHistory,
  'chat-info': chatInfo,
  'chevron-right': chevronRight,
  close,
  contacts,
  'contacts-active': contactsActive,
  'contacts-admin': contactsAdmin,
  emoji,
  favorite,
  'favorite-active': favoriteActive,
  file,
  image,
  logout,
  maximize,
  menu,
  minimize,
  moments,
  'moments-active': momentsActive,
  monitor,
  moon,
  more,
  phone,
  restore,
  search,
  'send-message': sendMessage,
  sun,
  video,
  voice,
  'wechat-logo': wechatLogo
} satisfies Record<string, ComponentType<SVGProps<SVGSVGElement>>>

export type IconName = keyof typeof ICONS

interface IconProps {
  name: IconName
  size?: number
  className?: string
}

/** 统一 SVG 图标入口：按名称渲染 assets/icons 下的 SVG（构建期由 SVGR 转成组件） */
export default function Icon({ name, size = 24, className }: IconProps): JSX.Element {
  const Svg = ICONS[name]
  return <Svg width={size} height={size} className={className} aria-hidden="true" />
}
