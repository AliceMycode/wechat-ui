import { isValidElement, type JSX, type ReactNode, useEffect, useRef, useState } from 'react'

interface EllipsisTextProps {
  className?: string
  /** 连“一个完整字符 + 省略号”都放不下时：true 显示 "..."，false 隐藏内容 */
  showEllipsis?: boolean
  /** 截断时把最小宽度锁定为“一个字符 + 省略号”，不再继续被压缩，让同行其他元素先收缩 */
  keepMinWidth?: boolean
  /** 折叠时保留占位（visibility:hidden）而不是 display:none，避免同行元素因空间释放跳动或复活 */
  reserveSpace?: boolean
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

/** 计算当前文本可用的宽度：横向 flex 父级需扣掉其他在流兄弟宽度与间距；纵向容器里元素独占一行，直接用父内容宽度 */
function getAvailableWidth(element: HTMLElement): number {
  const parent = element.parentElement
  if (!parent) return element.clientWidth
  const parentStyle = getComputedStyle(parent)
  const contentWidth =
    parent.clientWidth - parseFloat(parentStyle.paddingLeft) - parseFloat(parentStyle.paddingRight)
  const isRowFlex =
    parentStyle.display.includes('flex') && !parentStyle.flexDirection.startsWith('column')
  if (!isRowFlex) return Math.max(0, contentWidth)
  const gap = parseFloat(parentStyle.columnGap) || 0
  let siblingsWidth = 0
  let siblingsCount = 0
  for (const child of Array.from(parent.children)) {
    if (child === element) continue
    const style = getComputedStyle(child)
    if (style.position === 'absolute' || style.position === 'fixed') continue
    if (style.display === 'none') continue
    const sibling = child as HTMLElement
    siblingsCount += 1
    if (parseFloat(style.flexGrow) > 0) {
      // 可伸缩的兄弟会占满剩余空间，只按它锁定的最小宽度让出空间
      siblingsWidth += parseFloat(sibling.style.minWidth) || 0
    } else {
      siblingsWidth += sibling.offsetWidth
    }
  }
  return Math.max(0, contentWidth - siblingsWidth - gap * siblingsCount)
}

/**
 * 文本容器窄到连“一个完整字符 + 省略号”都放不下时，避免只露出半个字：
 * showEllipsis 为 true 显示 "..."，否则隐藏；能显示 “[字符]...” 时仍正常交给 CSS 截断
 */
export default function EllipsisText({
  className,
  showEllipsis = false,
  keepMinWidth = false,
  reserveSpace = false,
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
        element.style.minWidth = ''
        setCollapsed(false)
        return
      }
      const style = getComputedStyle(element)
      context.font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`
      const availableWidth = getAvailableWidth(element)
      if (context.measureText(text).width <= availableWidth) {
        element.style.minWidth = ''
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
      if (keepMinWidth && (visibleCount > 0 || reserveSpace)) {
        // 锁住“一字符 + 省略号”的最小宽度，让同行其他可收缩元素继续收缩；折叠占位时仍保留，避免释放空间
        const firstCharWidth = context.measureText(chars[0]).width
        element.style.minWidth = `${Math.ceil(firstCharWidth + ellipsisWidth)}px`
      } else {
        element.style.minWidth = ''
      }
      setCollapsed(visibleCount === 0)
    }
    update()
    // 隐藏后自身宽度变为 0，改为监听父级宽度变化（宽度由侧栏决定），避免折叠后无法恢复
    const observer = new ResizeObserver(update)
    if (parent) observer.observe(parent)
    observer.observe(element)
    return () => observer.disconnect()
  }, [children, keepMinWidth, reserveSpace])

  const classes = collapsed
    ? [className, showEllipsis ? '' : reserveSpace ? 'invisible truncate' : 'hidden']
        .filter(Boolean)
        .join(' ')
    : [className, 'truncate'].filter(Boolean).join(' ')

  return (
    <span ref={ref} className={classes}>
      {collapsed ? (showEllipsis ? '...' : reserveSpace ? children : null) : children}
    </span>
  )
}
