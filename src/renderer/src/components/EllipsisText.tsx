import { isValidElement, type JSX, type ReactNode, useEffect, useRef, useState } from 'react'

interface EllipsisTextProps {
  className?: string
  /** 连“一个完整字符 + 省略号”都放不下时：true 显示 "..."，false 直接隐藏内容 */
  showEllipsis?: boolean
  children: ReactNode
}

/** 提取 ReactNode 中的纯文本，用于测量截断后能显示几个字符 */
function extractText(node: ReactNode): string {
  if (typeof node === 'string' || typeof node === 'number') return String(node)
  if (Array.isArray(node)) return node.map(extractText).join('')
  if (isValidElement(node)) {
    return extractText((node.props as { children?: ReactNode }).children)
  }
  return ''
}

let measureContext: CanvasRenderingContext2D | null = null

/** 复用同一个 canvas 测量文字宽度 */
function getMeasureContext(): CanvasRenderingContext2D | null {
  if (!measureContext) {
    measureContext = document.createElement('canvas').getContext('2d')
  }
  return measureContext
}

/** 按父级 flex 行计算当前文本可用的宽度：父内容宽度 - 其他在流子元素宽度 - 间距 */
function getAvailableWidth(element: HTMLElement): number {
  const parent = element.parentElement
  if (!parent) return element.clientWidth
  const parentStyle = getComputedStyle(parent)
  const contentWidth =
    parent.clientWidth - parseFloat(parentStyle.paddingLeft) - parseFloat(parentStyle.paddingRight)
  const gap = parseFloat(parentStyle.columnGap) || 0
  let siblingsWidth = 0
  let siblingsCount = 0
  for (const child of Array.from(parent.children)) {
    if (child === element) continue
    const style = getComputedStyle(child)
    if (style.position === 'absolute' || style.position === 'fixed') continue
    if (style.display === 'none') continue
    siblingsWidth += (child as HTMLElement).offsetWidth
    siblingsCount += 1
  }
  return Math.max(0, contentWidth - siblingsWidth - gap * siblingsCount)
}

/**
 * 文本容器窄到连“一个完整字符 + 省略号”都放不下时，避免只露出半个字：
 * showEllipsis 为 true 显示 "..."，否则直接隐藏；能显示 “[字符]...” 时仍正常交给 CSS 截断
 */
export default function EllipsisText({
  className,
  showEllipsis = false,
  children
}: EllipsisTextProps): JSX.Element {
  const ref = useRef<HTMLSpanElement>(null)
  const [collapsed, setCollapsed] = useState(false)

  useEffect(() => {
    const element = ref.current
    if (!element) return
    const parent = element.parentElement
    const text = extractText(children)
    const update = (): void => {
      const chars = Array.from(text)
      const context = getMeasureContext()
      if (chars.length === 0 || !context) {
        setCollapsed(false)
        return
      }
      const style = getComputedStyle(element)
      context.font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`
      const availableWidth = getAvailableWidth(element)
      if (context.measureText(text).width <= availableWidth) {
        setCollapsed(false)
        return
      }
      // 模拟 text-overflow: ellipsis：逐个字符累加，直到放不下“前缀 + 省略号”
      const ellipsisWidth = context.measureText('…').width
      let visibleCount = 0
      let prefix = ''
      for (const char of chars) {
        const next = prefix + char
        if (context.measureText(next).width + ellipsisWidth > availableWidth) break
        prefix = next
        visibleCount += 1
      }
      setCollapsed(visibleCount === 0)
    }
    update()
    // 隐藏后自身宽度变为 0，改为监听父级宽度变化（宽度由侧栏决定），避免折叠后无法恢复
    const observer = new ResizeObserver(update)
    if (parent) observer.observe(parent)
    observer.observe(element)
    return () => observer.disconnect()
  }, [children])

  const classes = collapsed
    ? [className, showEllipsis ? '' : 'hidden'].filter(Boolean).join(' ')
    : [className, 'truncate'].filter(Boolean).join(' ')

  return (
    <span ref={ref} className={classes}>
      {collapsed ? (showEllipsis ? '...' : null) : children}
    </span>
  )
}
