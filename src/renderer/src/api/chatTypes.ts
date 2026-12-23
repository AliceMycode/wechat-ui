/**
 * 聊天领域类型。
 * 字段命名与后续后端表结构（conversation / chat_message / user_friend）对齐，
 * 雪花 ID 一律按字符串处理（超出 JS 安全整数范围）。
 */

/** 消息类型：文本 / 图片 / 文件 / 系统提示 */
export type MessageType = 'text' | 'image' | 'file' | 'system'

/** 消息发送状态：发送中 / 已发送 / 发送失败 */
export type MessageStatus = 'sending' | 'sent' | 'failed'

/** 会话类型：当前实现单聊，群聊字段先预留 */
export type ConversationType = 'single' | 'group'

/** 会话摘要 */
export interface Conversation {
  id: string
  type: ConversationType
  /** 单聊对方用户 ID；群聊为 null */
  peerId: string | null
  title: string
  /** 没有头像图时的占位文字，取昵称首字 */
  avatarText: string
  /** 会话列表预览文案（已格式化，如「[图片]」「[文件] 方案.pdf」） */
  lastMessage: string
  lastMessageTime: number
  unreadCount: number
  /** 未发送的输入草稿 */
  draft: string
}

/** 聊天消息 */
export interface ChatMessage {
  id: string
  conversationId: string
  senderId: string
  senderName: string
  senderAvatar: string
  type: MessageType
  /** 文本内容；图片/文件消息里为文件名 */
  content: string
  imageUrl: string | null
  fileUrl: string | null
  fileName: string | null
  fileSize: number | null
  status: MessageStatus
  isSelf: boolean
  createdAt: number
}

/** 好友 */
export interface Friend {
  userId: string
  nickname: string
  avatarText: string
  signature: string
  /** 联系人列表字母分组 */
  letter: string
  wechatId: string
  region: string
  remark: string
  tags: string[]
  /** 朋友权限说明 */
  momentsPermission: string
  source: string
  addedAt: string
}

export type FriendRequestStatus = 'pending' | 'accepted' | 'rejected'

/** 好友申请 */
export interface FriendRequest {
  id: string
  fromUserId: string
  nickname: string
  avatarText: string
  message: string
  status: FriendRequestStatus
  createdAt: number
}

/** 初始化聊天模块时拉取的全量快照 */
export interface ChatSnapshot {
  conversations: Conversation[]
  friends: Friend[]
  requests: FriendRequest[]
}

/** 发送消息入参 */
export interface SendMessageInput {
  conversationId: string
  type: MessageType
  content: string
  imageUrl?: string | null
  fileUrl?: string | null
  fileName?: string | null
  fileSize?: number | null
}

/** 处理好友申请的结果 */
export interface HandleRequestResult {
  request: FriendRequest
  friend: Friend | null
  /** 接受申请且此前没有会话时，服务端会顺带创建会话 */
  conversation: Conversation | null
}

/** 消息服务推送事件 */
export type ChatEvent = { type: 'message'; message: ChatMessage }
