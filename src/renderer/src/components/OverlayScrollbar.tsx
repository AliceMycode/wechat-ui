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
 * 滑块支持按住拖动：把鼠标位移反向换算成容器的 scrollTop。
 *
 * 只有 thumb 用 state 驱动渲染；其余状态放在 effect 闭包里（不触发重渲染，
 * 事件回调也能同步读到最新值，避免 useState 的异步更新 / 陈旧闭包问题）。
 */
export default function OverlayScrollbar(): JSX.Element | null {
  const [thumb, setThumb] = useState<ThumbState | null>(null)
  const thumbRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    /** 当前鼠标悬停（或正在拖动）的 .wx-scroll 容器 */
    let active: HTMLElement | null = null
    /** requestAnimationFrame 句柄：0 表示未排队，非 0 表示已有一帧在排队（用于合帧） */
    let frame = 0
    /** 监听 active 容器自身尺寸变化（窗口缩放等） */
    let resizeObserver: ResizeObserver | null = null
    /** 监听 active 容器内部 DOM 变化（增删消息、展开分组导致 scrollHeight 变化） */
    let mutationObserver: MutationObserver | null = null
    /** 是否正在拖动滑块 */
    let dragging = false
    /** 按下时鼠标在滑块内的纵向偏移，拖动时保持这个偏移，滑块不会跳动 */
    let dragOffset = 0

    /** 停止监听旧容器：切换 active 或卸载时必须调用，否则 observer 泄漏并继续触发 */
    const disconnectObservers = (): void => {
      resizeObserver?.disconnect()
      mutationObserver?.disconnect()
      resizeObserver = null
      mutationObserver = null
    }

    /**
     * 量出滚动区域的几何数据（绘制滑块与拖动滑块共用，保证两者公式一致）：
     * - rect：容器在视口中的位置和尺寸
     * - track：轨道长度（容器高度上下各去掉 INSET 留白）
     * - height：滑块长度（可视高度占总内容高度的比例 × track，最小 MIN_THUMB_HEIGHT）
     */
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

    /**
     * 在下一帧渲染前执行：根据 active 容器当前的滚动位置，算出滑块的
     * top / height / right（fixed 定位相对视口的坐标），交给 setThumb 触发重渲染。
     */
    const measure = (): void => {
      // 复位排队标记，允许后续事件重新 schedule 下一帧
      frame = 0
      const el = active
      if (!el) return
      // 元素已从 DOM 移除：清理状态并隐藏滑块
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

    /** 预约下一帧测量：同一帧内多次调用只会排一次，避免高频事件反复重算/重渲染 */
    const schedule = (): void => {
      if (!frame) frame = requestAnimationFrame(measure)
    }

    /**
     * 切换当前跟踪的滚动容器。元素没变直接跳过（高频 pointermove 下是快路径）；
     * 变了则断开旧 observer、给新元素重新挂上，并立即排一次测量。
     * 传 null 表示鼠标离开了所有滚动区域：只隐藏滑块，全局监听保持不动。
     */
    const setActive = (el: HTMLElement | null): void => {
      if (el === active) return
      active = el
      disconnectObservers()
      if (!el) {
        setThumb(null)
        return
      }
      // 容器尺寸变化（窗口缩放等）
      resizeObserver = new ResizeObserver(schedule)
      resizeObserver.observe(el)
      // 容器内容变化（增删节点 / 改文字 → scrollHeight 变化，此时既不触发 scroll 也不触发 resize）
      mutationObserver = new MutationObserver(schedule)
      mutationObserver.observe(el, { childList: true, subtree: true, characterData: true })
      schedule()
    }

    /** 在滑块上按下左键：进入拖动状态并捕获指针（拖出窗口也能继续收到移动/抬起） */
    const onPointerDown = (event: PointerEvent): void => {
      const el = active
      const thumbEl = thumbRef.current
      // 只在左键按在滑块本身、且当前有 active 容器时才开始拖动
      if (!el || !thumbEl || event.button !== 0 || event.target !== thumbEl) return
      // 记录鼠标在滑块内的偏移，拖动时滑块不会跳动；捕获指针保证移出窗口也能收到移动/抬起
      event.preventDefault()
      dragging = true
      dragOffset = event.clientY - thumbEl.getBoundingClientRect().top
      thumbEl.setPointerCapture(event.pointerId)
    }

    /** 松开 / 取消 / 失焦时结束拖动，释放指针捕获 */
    const onPointerUp = (event: PointerEvent): void => {
      if (!dragging) return
      dragging = false
      if (thumbRef.current?.hasPointerCapture(event.pointerId)) {
        thumbRef.current.releasePointerCapture(event.pointerId)
      }
    }

    /**
     * 全局鼠标移动：
     * 1. 拖动中：把鼠标 y 反向换算成滚动进度 → 设置 scrollTop
     * 2. 悬停中：根据鼠标下方最近的 .wx-scroll 切换 active
     */
    const onPointerMove = (event: PointerEvent): void => {
      if (dragging) {
        const el = active
        if (!el) return
        const { rect, track, height } = trackMetrics(el)
        const maxScroll = el.scrollHeight - el.clientHeight
        // 滑块在轨道内的可移动距离
        const range = track - height
        // 滑块当前应在的 top = 鼠标 y - 抓取偏移；减去轨道起点 (rect.top + INSET) 得到位移，
        // 再除以可移动距离 range 得到进度（measure 正向公式 top = 起点 + progress × range 的逆运算）
        const progress = range > 0 ? (event.clientY - dragOffset - (rect.top + INSET)) / range : 0
        // 夹在 [0, 1]：拖出轨道上下边界时停在顶部 / 底部，再映射回内容滚动距离
        el.scrollTop = Math.min(1, Math.max(0, progress)) * maxScroll
        schedule()
        return
      }
      // 鼠标停在滑块上时保持当前滚动区域，否则滑块会在指针下消失导致无法拖拽
      const thumbEl = thumbRef.current
      if (thumbEl && event.target instanceof Node && thumbEl.contains(event.target)) return
      // 向上找最近的滚动容器；找不到（鼠标在非滚动区）则为 null，隐藏滑块
      const target =
        event.target instanceof Element ? event.target.closest<HTMLElement>('.wx-scroll') : null
      setActive(target)
    }
    /** 鼠标移出窗口：拖动中忽略（靠指针捕获继续拖），否则隐藏滑块 */
    const onLeave = (): void => {
      if (!dragging) setActive(null)
    }
    /** 窗口失焦（Alt+Tab 等）：强制结束拖动，避免收不到 pointerup 导致 dragging 卡在 true */
    const onBlur = (): void => {
      dragging = false
      setActive(null)
    }
    /** 仅当滚动的正是 active 容器时才重算（document 捕获会收到页面里所有容器的 scroll） */
    const onScroll = (event: Event): void => {
      if (event.target === active) schedule()
    }
    /** 输入导致内容高度变化（如多行输入框撑高）时重算 */
    const onInput = (event: Event): void => {
      if (event.target === active) schedule()
    }
    /** 点击（如折叠/展开分组、切换页面）后 DOM 可能变化，下一帧重新测量 */
    const onClick = (): void => schedule()

    // scroll 不冒泡，必须用捕获阶段（第三个参数 true）才能在 document 上截到子元素滚动；
    // 注意 removeEventListener 时第三个参数也要保持一致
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

  // thumb 为 null 时不渲染任何东西（鼠标不在滚动区 / 内容无需滚动）
  if (!thumb) return null

  // 悬浮滑块：fixed 定位相对视口，位置/长度由 measure 算好后存在 thumb 里；
  // ref 用于悬停判定和 pointerdown 拖动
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
