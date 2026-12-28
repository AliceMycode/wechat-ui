import {
  type ChangeEvent,
  type JSX,
  type KeyboardEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
  useEffect,
  useRef,
  useState
} from 'react'
import { useChatStore } from '../../stores/chat'

/** 输入框高度范围与默认值（像素） */
const INPUT_MIN_HEIGHT = 80
const INPUT_MAX_HEIGHT = 342
const INPUT_DEFAULT_HEIGHT = 190
/** 主窗口最小高度（与主进程 minHeight 一致）及此时输入框可拉伸的最大高度（像素） */
const MIN_WINDOW_HEIGHT = 444
const MIN_WINDOW_MAX_INPUT_HEIGHT = 283

interface ToolbarButtonProps {
  label: string
  onClick?: () => void
  children: ReactNode
}

function ToolbarButton({ label, onClick, children }: ToolbarButtonProps): JSX.Element {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      onClick={onClick}
      className={[
        'flex h-7 w-7 items-center justify-center rounded-md',
        'text-[var(--wx-icon)] transition-colors hover:bg-[var(--wx-hover)]'
      ].join(' ')}
    >
      {children}
    </button>
  )
}

export default function MessageInput(): JSX.Element {
  const activeId = useChatStore((state) => state.activeId)
  const sendText = useChatStore((state) => state.sendText)
  const sendFiles = useChatStore((state) => state.sendFiles)
  const setDraft = useChatStore((state) => state.setDraft)
  const [text, setText] = useState('')
  const [inputHeight, setInputHeight] = useState(INPUT_DEFAULT_HEIGHT)
  const [maxInputHeight, setMaxInputHeight] = useState(INPUT_MAX_HEIGHT)
  const imageInputRef = useRef<HTMLInputElement>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const inputRootRef = useRef<HTMLDivElement>(null)
  const resizeDragRef = useRef<{ startY: number; startHeight: number } | null>(null)

  // 窗口高度变化时更新输入框最大可拉伸高度：
  // 主窗口处于最小高度时最大 283px，其余任意高度最大 342px（与微信一致）
  useEffect(() => {
    const root = inputRootRef.current
    const chatRoot = root?.parentElement
    if (!root || !chatRoot) return
    const updateMaxHeight = (): void => {
      setMaxInputHeight(
        window.innerHeight <= MIN_WINDOW_HEIGHT ? MIN_WINDOW_MAX_INPUT_HEIGHT : INPUT_MAX_HEIGHT
      )
    }
    updateMaxHeight()
    const observer = new ResizeObserver(updateMaxHeight)
    observer.observe(chatRoot)
    return () => observer.disconnect()
  }, [])

  // 实际显示高度不超过当前可用高度，保留 inputHeight 偏好以便窗口变高后恢复
  const visibleInputHeight = Math.min(inputHeight, maxInputHeight)

  const onResizeStart = (event: ReactPointerEvent<HTMLDivElement>): void => {
    if (event.button !== 0) return
    event.preventDefault()
    event.currentTarget.setPointerCapture(event.pointerId)
    resizeDragRef.current = { startY: event.clientY, startHeight: visibleInputHeight }
  }

  const onResizeMove = (event: ReactPointerEvent<HTMLDivElement>): void => {
    const drag = resizeDragRef.current
    if (!drag) return
    // 向上拖（clientY 变小）输入框变高，向下拖变矮
    const next = drag.startHeight + (drag.startY - event.clientY)
    setInputHeight(Math.min(maxInputHeight, Math.max(INPUT_MIN_HEIGHT, next)))
  }

  const onResizeEnd = (event: ReactPointerEvent<HTMLDivElement>): void => {
    resizeDragRef.current = null
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId)
    }
  }

  // 切换会话时恢复该会话的草稿
  useEffect(() => {
    const draft =
      useChatStore.getState().conversations.find((item) => item.id === activeId)?.draft ?? ''
    setText(draft)
  }, [activeId])

  const submit = async (): Promise<void> => {
    const content = text.trim()
    if (!content || !activeId) return
    setText('')
    setDraft(activeId, '')
    await sendText(content)
  }

  const onKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>): void => {
    // 中文输入法组合中按 Enter 是选词，不触发发送
    if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault()
      void submit()
    }
  }

  const onChangeText = (event: ChangeEvent<HTMLTextAreaElement>): void => {
    setText(event.target.value)
    if (activeId) setDraft(activeId, event.target.value)
  }

  const pickFiles = (event: ChangeEvent<HTMLInputElement>): void => {
    const files = Array.from(event.target.files ?? [])
    // 清空 value，允许连续选择同一个文件
    event.target.value = ''
    if (files.length > 0) void sendFiles(files)
  }

  const canSend = activeId !== null && text.trim().length > 0

  return (
    <div ref={inputRootRef} className="relative shrink-0 px-2 pb-2 pt-0">
      {/* 顶边拖拽条：按住上下拖动调整输入框高度 */}
      <div
        onPointerDown={onResizeStart}
        onPointerMove={onResizeMove}
        onPointerUp={onResizeEnd}
        onPointerCancel={onResizeEnd}
        className={[
          'absolute inset-x-3 top-1 z-10 h-1 -translate-y-1/2',
          'cursor-row-resize select-none'
        ].join(' ')}
      />
      <div
        style={{ height: visibleInputHeight }}
        className={[
          'flex flex-col overflow-hidden rounded-lg border-2',
          'border-[var(--wx-border)]'
        ].join(' ')}
      >
        <textarea
          value={text}
          onChange={onChangeText}
          onKeyDown={onKeyDown}
          placeholder={activeId ? '' : '请选择一个会话'}
          disabled={!activeId}
          className={[
            'wx-scroll min-h-0 flex-1 resize-none border-0 bg-transparent px-3 pt-2',
            'text-sm leading-6 text-[var(--wx-text)] outline-none',
            'placeholder:text-[var(--wx-text-tertiary)]'
          ].join(' ')}
        />

        <div className="flex shrink-0 items-center justify-between px-3 pb-2 pt-1">
          <div className="flex items-center gap-1">
            <ToolbarButton label="表情">
              <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
                <circle
                  cx="12"
                  cy="12"
                  r="8.5"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                />
                <circle cx="9" cy="10" r="1.1" fill="currentColor" />
                <circle cx="15" cy="10" r="1.1" fill="currentColor" />
                <path
                  d="M8.5 14c1 1.2 2.2 1.8 3.5 1.8s2.5-.6 3.5-1.8"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                />
              </svg>
            </ToolbarButton>
            <ToolbarButton label="发送图片" onClick={() => imageInputRef.current?.click()}>
              <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
                <rect
                  x="3.5"
                  y="4.5"
                  width="17"
                  height="15"
                  rx="2.5"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                />
                <circle cx="8.5" cy="9.5" r="1.5" fill="currentColor" />
                <path
                  d="M4.5 16.5l4.5-4.5 3.5 3.5 3-2.5 4 3.5"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinejoin="round"
                />
              </svg>
            </ToolbarButton>
            <ToolbarButton label="发送文件" onClick={() => fileInputRef.current?.click()}>
              <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  d={[
                    'M3.5 7a2 2 0 0 1 2-2h4l2 2h7a2 2 0 0 1 2 2v8',
                    'a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z'
                  ].join(' ')}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinejoin="round"
                />
              </svg>
            </ToolbarButton>
            <ToolbarButton label="聊天记录">
              <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
                <circle
                  cx="12"
                  cy="12"
                  r="8.5"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                />
                <path
                  d="M12 7.5V12l3 1.8"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </ToolbarButton>
          </div>

          <button
            type="button"
            disabled={!canSend}
            onClick={() => void submit()}
            className={[
              'rounded-md px-4 py-1.5 text-xs transition-colors',
              canSend
                ? 'bg-[var(--wx-accent)] text-white hover:bg-[var(--wx-accent-hover)]'
                : 'cursor-default bg-[var(--wx-input-bg)] text-[var(--wx-text-tertiary)]'
            ].join(' ')}
          >
            发送
          </button>
        </div>
      </div>

      <input
        ref={imageInputRef}
        type="file"
        accept="image/*"
        multiple
        hidden
        onChange={pickFiles}
      />
      <input ref={fileInputRef} type="file" multiple hidden onChange={pickFiles} />
    </div>
  )
}
