import { create } from 'zustand'
import * as chatApi from '../api/chat'
import type {
  ChatEvent,
  ChatMessage,
  Conversation,
  Friend,
  FriendRequest,
  MessageType
} from '../api/chatTypes'

interface ChatUser {
  userId: string
  nickname: string
}

/** 单个会话的滚动状态：位置、是否贴底 */
export interface ConversationScrollState {
  scrollTop: number
  stick: boolean
}

interface ChatState {
  ready: boolean
  currentUserId: string | null
  currentNickname: string
  conversations: Conversation[]
  activeId: string | null
  /** 按会话分组的内存消息；未打开的会话不预加载 */
  messages: Record<string, ChatMessage[]>
  /** 按会话保存的滚动状态，仅内存保存 */
  scrollStates: Record<string, ConversationScrollState>
  friends: Friend[]
  requests: FriendRequest[]
  init: (user: ChatUser) => Promise<void>
  reset: () => void
  setActive: (id: string) => Promise<void>
  setDraft: (id: string, draft: string) => void
  setScrollState: (id: string, scrollState: ConversationScrollState) => void
  sendText: (text: string) => Promise<void>
  sendFiles: (files: File[]) => Promise<void>
  handleRequest: (id: string, accept: boolean) => Promise<void>
  openChatWithFriend: (userId: string) => Promise<void>
}

/** 取消订阅函数放在模块级，避免进入 store 状态 */
let unsubscribe: (() => void) | null = null
/** 自增令牌：丢弃 StrictMode 双挂载或快速切换账号时的过期初始化结果 */
let initToken = 0

function sortByTime(list: Conversation[]): Conversation[] {
  return [...list].sort((a, b) => b.lastMessageTime - a.lastMessageTime)
}

function previewOf(type: MessageType, content: string, fileName: string | null): string {
  if (type === 'image') return '[图片]'
  if (type === 'file') return `[文件] ${fileName ?? content}`
  return content
}

function makeTempId(): string {
  return `local_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`
}

export const useChatStore = create<ChatState>()((set, get) => {
  /** 本地消息与会话摘要的同步更新（乐观发送、发送完成、失败共用） */
  const upsertLocal = (message: ChatMessage): void => {
    set((state) => {
      const list = state.messages[message.conversationId] ?? []
      const exists = list.some((item) => item.id === message.id)
      return {
        messages: {
          ...state.messages,
          [message.conversationId]: exists
            ? list.map((item) => (item.id === message.id ? message : item))
            : [...list, message]
        },
        conversations: sortByTime(
          state.conversations.map((conversation) => {
            if (conversation.id !== message.conversationId) return conversation
            return {
              ...conversation,
              lastMessage: previewOf(message.type, message.content, message.fileName),
              lastMessageTime: message.createdAt
            }
          })
        )
      }
    })
  }

  const replaceLocal = (tempId: string, saved: ChatMessage): void => {
    set((state) => {
      const list = state.messages[saved.conversationId] ?? []
      return {
        messages: {
          ...state.messages,
          [saved.conversationId]: list.map((item) => (item.id === tempId ? saved : item))
        }
      }
    })
    upsertLocal(saved)
  }

  const markLocalFailed = (tempId: string, conversationId: string): void => {
    set((state) => {
      const list = state.messages[conversationId] ?? []
      return {
        messages: {
          ...state.messages,
          [conversationId]: list.map((item) =>
            item.id === tempId ? { ...item, status: 'failed' } : item)
        }
      }
    })
  }

  /** 处理新消息推送：更新会话摘要、未读数，并在已加载时追加到消息列表 */
  const applyEvent = (event: ChatEvent): void => {
    const incoming = event.message
    set((state) => {
      const conversations = sortByTime(
        state.conversations.map((conversation) => {
          if (conversation.id !== incoming.conversationId) return conversation
          return {
            ...conversation,
            lastMessage: previewOf(incoming.type, incoming.content, incoming.fileName),
            lastMessageTime: incoming.createdAt,
            unreadCount:
              state.activeId === incoming.conversationId ? 0 : conversation.unreadCount + 1
          }
        })
      )

      const list = state.messages[incoming.conversationId]
      if (!list) return { conversations }

      const withIncoming = list.some((item) => item.id === incoming.id) ? list : [...list, incoming]
      return {
        conversations,
        messages: { ...state.messages, [incoming.conversationId]: withIncoming }
      }
    })
  }

  return {
    ready: false,
    currentUserId: null,
    currentNickname: '',
    conversations: [],
    activeId: null,
    messages: {},
    scrollStates: {},
    friends: [],
    requests: [],

    async init(user) {
      if (get().ready && get().currentUserId === user.userId) return
      const token = ++initToken
      unsubscribe?.()
      unsubscribe = chatApi.subscribeChatEvents(applyEvent)

      const snapshot = await chatApi.initializeChat(user)
      if (token !== initToken) return

      set({
        ready: true,
        currentUserId: user.userId,
        currentNickname: user.nickname,
        conversations: sortByTime(snapshot.conversations),
        friends: snapshot.friends,
        requests: snapshot.requests,
        activeId: null,
        messages: {},
        scrollStates: {}
      })
    },

    reset() {
      initToken += 1
      unsubscribe?.()
      unsubscribe = null
      chatApi.resetChat()
      set({
        ready: false,
        currentUserId: null,
        currentNickname: '',
        conversations: [],
        activeId: null,
        messages: {},
        scrollStates: {},
        friends: [],
        requests: []
      })
    },

    async setActive(id) {
      set((state) => ({
        activeId: id,
        conversations: state.conversations.map((conversation) =>
          conversation.id === id ? { ...conversation, unreadCount: 0 } : conversation)
      }))

      if (!get().messages[id]) {
        const list = await chatApi.fetchMessages(id)
        set((state) => {
          const existing = state.messages[id] ?? []
          const merged = [...list]
          existing.forEach((message) => {
            if (!merged.some((item) => item.id === message.id)) merged.push(message)
          })
          merged.sort((a, b) => a.createdAt - b.createdAt)
          return { messages: { ...state.messages, [id]: merged } }
        })
      }

      await chatApi.markConversationRead(id)
    },

    setDraft(id, draft) {
      set((state) => ({
        conversations: state.conversations.map((conversation) =>
          conversation.id === id ? { ...conversation, draft } : conversation)
      }))
    },

    setScrollState(id, scrollState) {
      set((state) => ({
        scrollStates: { ...state.scrollStates, [id]: scrollState }
      }))
    },

    async sendText(text) {
      const content = text.trim()
      const { activeId, currentUserId, currentNickname } = get()
      if (!activeId || !content || !currentUserId) return

      const temp: ChatMessage = {
        id: makeTempId(),
        conversationId: activeId,
        senderId: currentUserId,
        senderName: currentNickname,
        senderAvatar: currentNickname.slice(0, 1),
        type: 'text',
        content,
        imageUrl: null,
        fileUrl: null,
        fileName: null,
        fileSize: null,
        status: 'sending',
        isSelf: true,
        createdAt: Date.now()
      }
      upsertLocal(temp)

      try {
        const saved = await chatApi.sendMessage({
          conversationId: activeId,
          type: 'text',
          content
        })
        replaceLocal(temp.id, saved)
      } catch {
        markLocalFailed(temp.id, activeId)
      }
    },

    async sendFiles(files) {
      const { activeId } = get()
      if (!activeId || files.length === 0) return

      const sendOne = async (file: File): Promise<void> => {
        const isImage = file.type.startsWith('image/')
        const url = URL.createObjectURL(file)
        const temp: ChatMessage = {
          id: makeTempId(),
          conversationId: activeId,
          senderId: get().currentUserId ?? '',
          senderName: get().currentNickname,
          senderAvatar: get().currentNickname.slice(0, 1),
          type: isImage ? 'image' : 'file',
          content: file.name,
          imageUrl: isImage ? url : null,
          fileUrl: isImage ? null : url,
          fileName: file.name,
          fileSize: file.size,
          status: 'sending',
          isSelf: true,
          createdAt: Date.now()
        }
        upsertLocal(temp)

        try {
          const saved = await chatApi.sendMessage({
            conversationId: activeId,
            type: temp.type,
            content: file.name,
            imageUrl: temp.imageUrl,
            fileUrl: temp.fileUrl,
            fileName: file.name,
            fileSize: file.size
          })
          replaceLocal(temp.id, saved)
        } catch {
          markLocalFailed(temp.id, activeId)
        }
      }

      await Promise.all(files.map((file) => sendOne(file)))
    },

    async handleRequest(id, accept) {
      try {
        const result = await chatApi.handleFriendRequest(id, accept)
        set((state) => {
          const exists = result.friend
            ? state.friends.some((friend) => friend.userId === result.friend?.userId)
            : true
          const friends =
            result.friend && !exists ? [...state.friends, result.friend] : state.friends
          const conversations = result.conversation
            ? sortByTime([
                ...state.conversations.filter((item) => item.id !== result.conversation?.id),
                result.conversation
              ])
            : state.conversations
          return {
            requests: state.requests.map((item) => (item.id === id ? result.request : item)),
            friends,
            conversations
          }
        })
      } catch {
        // 申请可能已被处理，静默失败即可，列表会由下一次拉取校正
      }
    },

    async openChatWithFriend(userId) {
      const conversation = get().conversations.find((item) => item.peerId === userId)
      if (conversation) {
        await get().setActive(conversation.id)
      }
    }
  }
})
