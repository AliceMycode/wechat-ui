import { type RefObject, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useChatStore } from '../stores/chat'

/** 距底部不超过 80px 视为贴底 */
const SCROLL_BOTTOM_THRESHOLD = 80

interface UseChatScrollOptions {
  activeId: string | null
  loaded: boolean
  messageCount: number
}

interface ChatScrollResult {
  listRef: RefObject<HTMLDivElement>
  onScroll: () => void
  showJumpToLatest: boolean
  jumpToLatest: () => void
}

export function useChatScroll({
  activeId,
  loaded,
  messageCount
}: UseChatScrollOptions): ChatScrollResult {
  const listRef = useRef<HTMLDivElement>(null)
  // 切换 / 恢复期间忽略内容替换、浏览器夹取 scrollTop 触发的 scroll 事件
  const restoringRef = useRef(true)
  // 已完成恢复的会话 id，用于识别“同一会话内新消息”与“切换会话”
  const restoredIdRef = useRef<string | null>(null)
  const [showJumpToLatest, setShowJumpToLatest] = useState(false)

  // 合并切换恢复与同会话新消息贴底：
  // 会话切换后消息未返回时保持守卫；消息就绪后按保存状态恢复；同会话追加消息仅原贴底时跟随
  useLayoutEffect(() => {
    const element = listRef.current
    if (!activeId || !element) {
      restoredIdRef.current = null
      return
    }

    if (!loaded) {
      restoringRef.current = true
      restoredIdRef.current = null
      setShowJumpToLatest(false)
      return
    }

    restoringRef.current = true
    const { scrollStates, setScrollState } = useChatStore.getState()
    const state = scrollStates[activeId]

    if (restoredIdRef.current === activeId) {
      if (!state || state.stick) {
        element.scrollTop = element.scrollHeight
      }
    } else {
      restoredIdRef.current = activeId
      if (!state || state.stick) {
        element.scrollTop = element.scrollHeight
        setScrollState(activeId, {
          scrollTop: element.scrollTop,
          stick: true
        })
        setShowJumpToLatest(false)
      } else {
        element.scrollTop = state.scrollTop
        setScrollState(activeId, {
          scrollTop: element.scrollTop,
          stick: false
        })
        setShowJumpToLatest(true)
      }
    }

    // 等浏览器夹取 / 程序赋值触发的 scroll 事件都派发完，再恢复记录用户滚动
    const frame = requestAnimationFrame(() => {
      restoringRef.current = false
    })
    return () => cancelAnimationFrame(frame)
  }, [activeId, loaded, messageCount])

  // 聊天记录区高度变化（上下拖拽输入框、缩放窗口）时：原本停在底部就贴底；
  // 浏览历史时按高度变化量反向调整 scrollTop，让可视区底部内容跟随输入框顶边移动（被挤压时整体上移）
  useEffect(() => {
    const element = listRef.current
    if (!element || !activeId) return
    let lastHeight = element.clientHeight
    const observer = new ResizeObserver(() => {
      const nextHeight = element.clientHeight
      const heightDelta = nextHeight - lastHeight
      lastHeight = nextHeight
      if (restoringRef.current) return
      const { scrollStates } = useChatStore.getState()
      const state = scrollStates[activeId]
      if (!state || state.stick) {
        element.scrollTop = element.scrollHeight
      } else if (heightDelta !== 0) {
        element.scrollTop = Math.max(0, element.scrollTop - heightDelta)
      }
    })
    observer.observe(element)
    return () => observer.disconnect()
  }, [activeId])

  const onScroll = (): void => {
    const element = listRef.current
    if (!element || !activeId || restoringRef.current) return
    const { scrollStates, setScrollState } = useChatStore.getState()
    if (!scrollStates[activeId]) return
    const stick =
      element.scrollHeight - element.scrollTop - element.clientHeight <= SCROLL_BOTTOM_THRESHOLD
    setScrollState(activeId, { scrollTop: element.scrollTop, stick })
    // 滚回底部后隐藏按钮；之后再向上滚也不会重新显示（只有恢复历史位置时才会显示）
    if (stick) {
      setShowJumpToLatest(false)
    }
  }

  const jumpToLatest = (): void => {
    const element = listRef.current
    if (!element || !activeId) return
    element.scrollTop = element.scrollHeight
    useChatStore.getState().setScrollState(activeId, {
      scrollTop: element.scrollTop,
      stick: true
    })
    setShowJumpToLatest(false)
  }

  return { listRef, onScroll, showJumpToLatest, jumpToLatest }
}
