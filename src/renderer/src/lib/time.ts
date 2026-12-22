const MINUTE = 60_000
const DAY = 24 * 60 * MINUTE
const WEEKDAYS = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六']

function pad(value: number): string {
  return value < 10 ? `0${value}` : String(value)
}

function clock(date: Date): string {
  return `${pad(date.getHours())}:${pad(date.getMinutes())}`
}

function startOfDay(date: Date): number {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime()
}

/** 会话列表右上角时间：今天 HH:mm / 昨天 HH:mm / 本周 星期X / 今年 M/D / 更早 YYYY/M/D */
export function formatConversationTime(timestamp: number): string {
  const date = new Date(timestamp)
  const now = new Date()
  const dayDiff = Math.floor((startOfDay(now) - startOfDay(date)) / DAY)
  if (dayDiff <= 0) return clock(date)
  if (dayDiff === 1) return `昨天 ${clock(date)}`
  if (dayDiff < 7) return WEEKDAYS[date.getDay()]
  if (date.getFullYear() === now.getFullYear()) {
    return `${date.getMonth() + 1}/${date.getDate()}`
  }
  return `${date.getFullYear()}/${date.getMonth() + 1}/${date.getDate()}`
}

/** 消息流里的居中时间：今天 HH:mm / 昨天 HH:mm / 今年 M月D日 HH:mm / 更早 YYYY年M月D日 HH:mm */
export function formatMessageTime(timestamp: number): string {
  const date = new Date(timestamp)
  const now = new Date()
  const dayDiff = Math.floor((startOfDay(now) - startOfDay(date)) / DAY)
  if (dayDiff <= 0) return clock(date)
  if (dayDiff === 1) return `昨天 ${clock(date)}`
  if (date.getFullYear() === now.getFullYear()) {
    return `${date.getMonth() + 1}月${date.getDate()}日 ${clock(date)}`
  }
  return `${date.getFullYear()}年${date.getMonth() + 1}月${date.getDate()}日 ${clock(date)}`
}

/** 相邻消息间隔超过 5 分钟才插入时间标签 */
export function shouldShowTimeLabel(previous: number | null, current: number): boolean {
  if (previous === null) return true
  return current - previous > 5 * MINUTE
}
