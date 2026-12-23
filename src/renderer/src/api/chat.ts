/**
 * 聊天接口契约。
 *
 * 后端聊天模块尚未实现，当前全部转发到本地 mock（src/mock/chat.ts）。
 * 后续接入真实后端时，按下表把实现换成 request<T>() 即可，方法签名保持不变：
 *   GET  /api/conversations                       → initializeChat
 *   GET  /api/conversations/{id}/messages         → fetchMessages
 *   POST /api/messages                            → sendMessage
 *   POST /api/conversations/{id}/read             → markConversationRead
 *   POST /api/friends/requests/{id}/handle        → handleFriendRequest
 *   WS   /ws?token=                               → subscribeChatEvents
 */
import * as mock from '../mock/chat'
import type {
  ChatEvent,
  ChatMessage,
  ChatSnapshot,
  HandleRequestResult,
  SendMessageInput
} from './chatTypes'

export interface ChatUser {
  userId: string
  nickname: string
}

/** 初始化：拉取会话、好友、好友申请 */
export function initializeChat(user: ChatUser): Promise<ChatSnapshot> {
  return mock.fetchSnapshot(user)
}

/** 拉取某个会话的消息 */
export function fetchMessages(conversationId: string): Promise<ChatMessage[]> {
  return mock.fetchMessages(conversationId)
}

/** 发送文字 / 图片 / 文件消息 */
export function sendMessage(input: SendMessageInput): Promise<ChatMessage> {
  return mock.sendMessage(input)
}

/** 标记会话已读 */
export function markConversationRead(conversationId: string): Promise<void> {
  return mock.markRead(conversationId)
}

/** 接受或拒绝好友申请 */
export function handleFriendRequest(id: string, accept: boolean): Promise<HandleRequestResult> {
  return mock.handleFriendRequest(id, accept)
}

/** 订阅消息推送，返回取消订阅函数 */
export function subscribeChatEvents(handler: (event: ChatEvent) => void): () => void {
  return mock.subscribe(handler)
}

/** 退出登录时清理 mock 数据 */
export function resetChat(): void {
  mock.reset()
}
