import { type JSX, useEffect, useRef, useState } from 'react'

interface ThumbState {
  top: number
  height: number
  right: number
}

/** 滑块距滚动区域上下边缘的留白，以及最小高度（像素） */
const INSET = 4
const MIN_THUMB_HEIGHT = 32

/**
 * 悬浮滚动条。
 *
 * 原生滚动条已在 .wx-scroll 上隐藏（避免占用布局宽度导致内容抖动），
 * 这里全局跟踪鼠标所在的 .wx-scroll 元素，鼠标悬停时在右侧绘制圆角滑块，
 * 并随滚动 / 内容变化（展开联系人、输入多行文本等）同步位置与长度。
 */
export default function OverlayScrollbar(): JSX.Element | null {
  const [thumb, setThumb] = useState<ThumbState | null>(null)
  const thumbRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    let active: HTMLElement | null = null
    let frame = 0
    let resizeObserver: ResizeObserver | null = null
    let mutationObserver: MutationObserver | null = null
    let dragging = false
    let dragOffset = 0

    const disconnectObservers = (): void => {
      resizeObserver?.disconnect()
      mutationObserver?.disconnect()
      resizeObserver = null
      mutationObserver = null
    }

    /** 计算滚动区域的轨道长度与滑块高度（布局与拖动共用） */
    const trackMetrics = (el: HTMLElement): { rect: DOMRect; track: number; height: number } => {
      const rect = el.getBoundingClientRect()
      // 轨道高度
      const track = rect.height - INSET * 2
      // 滚动条高度
      const height = Math.max(
        MIN_THUMB_HEIGHT,
        Math.round((el.clientHeight / el.scrollHeight) * track)
      )
      return { rect, track, height }
    }

    const measure = (): void => {
      frame = 0
      const el = active
      if (!el) return
      if (!el.isConnected) {
        active = null
        disconnectObservers()
        setThumb(null)
        return
      }
      // +1 是为了容忍浏览器亚像素取整误差（比如 0.5px 的差异不应触发滚动条）。
      if (el.scrollHeight <= el.clientHeight + 1) {
        setThumb(null)
        return
      }
      const { rect, track, height } = trackMetrics(el)
      const maxScroll = el.scrollHeight - el.clientHeight
      // 归一化到 [0, 1]，表示滚动进度
      const progress = maxScroll > 0 ? el.scrollTop / maxScroll : 0
      // progress * (track - height)：把内容滚动的距离映射成滚动条再轨道移动的距离
      const top = rect.top + INSET + progress * (track - height)
      setThumb({
        top: Math.round(top),
        height,
        // 视口宽度 - 容器右边缘到视口左边缘的距离
        right: Math.round(window.innerWidth - rect.right + 2)
      })
    }

    const schedule = (): void => {
      if (!frame) frame = requestAnimationFrame(measure)
    }

    const setActive = (el: HTMLElement | null): void => {
      if (el === active) return
      active = el
      disconnectObservers()
      if (!el) {
        setThumb(null)
        return
      }
      resizeObserver = new ResizeObserver(schedule)
      resizeObserver.observe(el)
      mutationObserver = new MutationObserver(schedule)
      mutationObserver.observe(el, { childList: true, subtree: true, characterData: true })
      schedule()
    }

    const onPointerDown = (event: PointerEvent): void => {
      const el = active
      const thumbEl = thumbRef.current
      if (!el || !thumbEl || event.button !== 0 || event.target !== thumbEl) return
      // 记录鼠标在滑块内的偏移，拖动时滑块不会跳动；捕获指针保证移出窗口也能收到移动/抬起
      event.preventDefault()
      dragging = true
      dragOffset = event.clientY - thumbEl.getBoundingClientRect().top
      thumbEl.setPointerCapture(event.pointerId)
    }

    const onPointerUp = (event: PointerEvent): void => {
      if (!dragging) return
      dragging = false
      if (thumbRef.current?.hasPointerCapture(event.pointerId)) {
        thumbRef.current.releasePointerCapture(event.pointerId)
      }
    }

    const onPointerMove = (event: PointerEvent): void => {
      if (dragging) {
        const el = active
        if (!el) return
        const { rect, track, height } = trackMetrics(el)
        const maxScroll = el.scrollHeight - el.clientHeight
        const range = track - height
        const progress = range > 0 ? (event.clientY - dragOffset - (rect.top + INSET)) / range : 0
        el.scrollTop = Math.min(1, Math.max(0, progress)) * maxScroll
        schedule()
        return
      }
      // 鼠标停在滑块上时保持当前滚动区域，否则滑块会在指针下消失导致无法拖拽
      const thumbEl = thumbRef.current
      if (thumbEl && event.target instanceof Node && thumbEl.contains(event.target)) return
      const target =
        event.target instanceof Element ? event.target.closest<HTMLElement>('.wx-scroll') : null
      setActive(target)
    }
    const onLeave = (): void => {
      if (!dragging) setActive(null)
    }
    const onBlur = (): void => {
      dragging = false
      setActive(null)
    }
    const onScroll = (event: Event): void => {
      if (event.target === active) schedule()
    }
    const onInput = (event: Event): void => {
      if (event.target === active) schedule()
    }
    const onClick = (): void => schedule()

    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('pointermove', onPointerMove)
    document.addEventListener('pointerup', onPointerUp)
    document.addEventListener('pointercancel', onPointerUp)
    document.addEventListener('scroll', onScroll, true)
    document.addEventListener('input', onInput, true)
    // 点击（如折叠/展开分组、切换页面）后 DOM 可能变化，下一帧重新测量
    document.addEventListener('click', onClick, true)
    document.documentElement.addEventListener('pointerleave', onLeave)
    window.addEventListener('blur', onBlur)
    return () => {
      if (frame) cancelAnimationFrame(frame)
      disconnectObservers()
      document.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('pointermove', onPointerMove)
      document.removeEventListener('pointerup', onPointerUp)
      document.removeEventListener('pointercancel', onPointerUp)
      document.removeEventListener('scroll', onScroll, true)
      document.removeEventListener('input', onInput, true)
      document.removeEventListener('click', onClick, true)
      document.documentElement.removeEventListener('pointerleave', onLeave)
      window.removeEventListener('blur', onBlur)
    }
  }, [])

  if (!thumb) return null

  return (
    <div
      ref={thumbRef}
      aria-hidden="true"
      className={[
        'fixed z-40 w-2 select-none rounded-full',
        'bg-[var(--wx-scrollbar)]'
      ].join(' ')}
      style={{ top: thumb.top, right: thumb.right, height: thumb.height }}
    />
  )
}
