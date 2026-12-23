import type { JSX } from 'react'
import type { ChatMessage } from '../../api/chatTypes'
import { fileExtension, formatFileSize } from '../../lib/format'
import Avatar from './Avatar'

interface MessageBubbleProps {
  message: ChatMessage
  onPreviewImage: (url: string) => void
}

/** 文件卡片按扩展名着色 */
const FILE_COLORS: Record<string, string> = {
  pdf: '#eb5757',
  doc: '#2f80ed',
  docx: '#2f80ed',
  xls: '#27ae60',
  xlsx: '#27ae60',
  csv: '#27ae60',
  ppt: '#f2994a',
  pptx: '#f2994a',
  zip: '#e0a800',
  rar: '#e0a800',
  '7z': '#e0a800',
  txt: '#828282',
  mp3: '#9b51e0',
  mp4: '#9b51e0'
}

export default function MessageBubble({
  message,
  onPreviewImage
}: MessageBubbleProps): JSX.Element {
  if (message.type === 'system') {
    return (
      <div className="my-3 text-center text-xs text-[var(--wx-text-secondary)]">
        {message.content}
      </div>
    )
  }

  const renderFileCard = (): JSX.Element => {
    const extension = fileExtension(message.fileName ?? message.content)
    const inner = (
      <>
        <span
          className={[
            'flex h-11 w-11 shrink-0 items-center justify-center rounded-lg',
            'text-xs font-semibold uppercase text-white'
          ].join(' ')}
          style={{ backgroundColor: FILE_COLORS[extension] ?? '#828282' }}
        >
          {extension || 'FILE'}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm text-[var(--wx-text)]">
            {message.fileName ?? message.content}
          </span>
          <span className="block text-xs text-[var(--wx-text-tertiary)]">
            {formatFileSize(message.fileSize ?? 0)}
          </span>
        </span>
      </>
    )
    const cardClass = [
      'flex w-64 items-center gap-3 rounded-lg border border-[var(--wx-border)]',
      'bg-[var(--wx-bubble-other)] p-3'
    ].join(' ')

    if (message.fileUrl) {
      return (
        <a
          href={message.fileUrl}
          download={message.fileName ?? undefined}
          className={[cardClass, 'hover:bg-[var(--wx-hover)]'].join(' ')}
        >
          {inner}
        </a>
      )
    }
    return <div className={cardClass}>{inner}</div>
  }

  const renderBody = (): JSX.Element => {
    if (message.type === 'image' && message.imageUrl) {
      return (
        <button
          type="button"
          onClick={() => onPreviewImage(message.imageUrl ?? '')}
          className={[
            'overflow-hidden rounded-lg border border-[var(--wx-border)]',
            'bg-[var(--wx-bubble-other)]'
          ].join(' ')}
        >
          <img
            src={message.imageUrl}
            alt="图片消息"
            className="max-h-[220px] max-w-[240px] object-cover"
          />
        </button>
      )
    }
    if (message.type === 'file') {
      return renderFileCard()
    }
    return (
      <div
        className={[
          'relative whitespace-pre-wrap break-words rounded-md px-3 py-2',
          'text-sm leading-5',
          message.isSelf
            ? 'bg-[var(--wx-bubble-self)] text-[var(--wx-bubble-self-text)]'
            : 'bg-[var(--wx-bubble-other)] text-[var(--wx-bubble-other-text)]'
        ].join(' ')}
      >
        {/* 指向头像的小三角（微信气泡尾巴：高 10px、突出 5px，垂直居中） */}
        <span
          aria-hidden="true"
          className={[
            'absolute top-1/2 h-0 w-0 -translate-y-1/2 border-y-[5px] border-y-transparent',
            message.isSelf
              ? '-right-[5px] border-l-[5px] border-l-[var(--wx-bubble-self)]'
              : '-left-[5px] border-r-[5px] border-r-[var(--wx-bubble-other)]'
          ].join(' ')}
        />
        {message.content}
      </div>
    )
  }

  return (
    <div className={['flex gap-3.5', message.isSelf ? 'flex-row-reverse' : 'flex-row'].join(' ')}>
      <Avatar text={message.senderAvatar || message.senderName} className="h-9 w-9" />
      <div
        className={[
          'flex min-w-0 max-w-[70%] flex-col',
          message.isSelf ? 'items-end' : 'items-start'
        ].join(' ')}
      >
        {renderBody()}
        {message.isSelf && message.status !== 'sent' && (
          <div
            className={[
              'mt-1 flex h-4 items-center gap-1 text-[11px]',
              'text-[var(--wx-text-tertiary)]'
            ].join(' ')}
          >
            {message.status === 'sending' && (
              <>
                <span
                  className={[
                    'h-3 w-3 animate-spin rounded-full border',
                    'border-[var(--wx-text-tertiary)] border-t-transparent'
                  ].join(' ')}
                />
                <span>发送中</span>
              </>
            )}
            {message.status === 'failed' && (
              <span className="text-[var(--wx-danger)]">发送失败</span>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
