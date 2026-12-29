/**
 * 本地聊天 mock。
 *
 * 后端聊天模块尚未实现，这里用内存数据 + 定时器模拟「接口拉取 + 消息推送」，
 * 让前端聊天 UI 和交互可以先跑通：
 *   - fetchSnapshot / fetchMessages 模拟接口返回（带延迟）
 *   - sendMessage 发送成功后安排一条对方回复，通过 subscribe 推送
 *
 * 接入真实后端后删除本文件，改由 api/chat.ts 请求后端即可。
 */
import type {
  ChatEvent,
  ChatMessage,
  ChatSnapshot,
  Conversation,
  Friend,
  FriendRequest,
  HandleRequestResult,
  MessageType,
  SendMessageInput
} from '../api/chatTypes'

interface MockUser {
  userId: string
  nickname: string
}

const MINUTE = 60_000
const HOUR = 60 * MINUTE
const DAY = 24 * HOUR

/** 图片消息示例：内联 SVG data URI，离线也能显示 */
const DEMO_IMAGE = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(
  [
    '<svg xmlns="http://www.w3.org/2000/svg" width="240" height="160" viewBox="0 0 240 160">',
    '<rect width="240" height="160" fill="#d7e8ff"/>',
    '<circle cx="175" cy="45" r="18" fill="#f6b73c"/>',
    '<path d="M0 132 L70 70 L120 112 L160 82 L240 140 L240 160 L0 160Z" fill="#7fb8f5"/>',
    '<path d="M0 150 L55 110 L110 145 L170 115 L240 155 L240 160 L0 160Z" fill="#5b97e0"/>',
    '</svg>'
  ].join('')
)}`

/** 模拟网络往返延迟 */
function delay(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms)
  })
}

let currentUser: MockUser | null = null
let conversations: Conversation[] = []
let messages: Record<string, ChatMessage[]> = {}
let friends: Friend[] = []
let requests: FriendRequest[] = []
let initialized = false
/** 每次重置 +1，用于丢弃上一轮会话遗留的定时器 */
let generation = 0
let idSeed = 0
const listeners = new Set<(event: ChatEvent) => void>()

function nextId(prefix: string): string {
  idSeed += 1
  return `${prefix}_${idSeed}`
}

function emit(event: ChatEvent): void {
  listeners.forEach((listener) => listener(event))
}

function byTimeDesc(a: Conversation, b: Conversation): number {
  return b.lastMessageTime - a.lastMessageTime
}

function previewOf(type: MessageType, content: string, fileName: string | null): string {
  if (type === 'image') return '[图片]'
  if (type === 'file') return `[文件] ${fileName ?? content}`
  return content
}

function updateConversation(conversationId: string, message: ChatMessage): void {
  const conversation = conversations.find((item) => item.id === conversationId)
  if (!conversation) return
  conversation.lastMessage = previewOf(message.type, message.content, message.fileName)
  conversation.lastMessageTime = message.createdAt
}

interface AddMessageOptions {
  senderId: string
  senderName: string
  senderAvatar: string
  type: MessageType
  content: string
  createdAt: number
  isSelf: boolean
  imageUrl?: string | null
  fileUrl?: string | null
  fileName?: string | null
  fileSize?: number | null
}

function addMessage(conversationId: string, options: AddMessageOptions): ChatMessage {
  const list = messages[conversationId] ?? []
  const message: ChatMessage = {
    id: nextId('m'),
    conversationId,
    senderId: options.senderId,
    senderName: options.senderName,
    senderAvatar: options.senderAvatar,
    type: options.type,
    content: options.content,
    imageUrl: options.imageUrl ?? null,
    fileUrl: options.fileUrl ?? null,
    fileName: options.fileName ?? null,
    fileSize: options.fileSize ?? null,
    status: 'sent',
    isSelf: options.isSelf,
    createdAt: options.createdAt
  }
  list.push(message)
  messages[conversationId] = list
  updateConversation(conversationId, message)
  return message
}

function addConversation(id: string, friend: Friend, unreadCount: number): Conversation {
  const conversation: Conversation = {
    id,
    type: 'single',
    peerId: friend.userId,
    title: friend.nickname,
    avatarText: friend.avatarText,
    lastMessage: '',
    lastMessageTime: 0,
    unreadCount,
    draft: ''
  }
  conversations.push(conversation)
  messages[conversation.id] = []
  return conversation
}

/** 快捷添加一条文本消息（seed 用） */
function addTextMessage(
  conversationId: string,
  friend: Friend,
  isSelf: boolean,
  content: string,
  createdAt: number
): void {
  const selfName = currentUser?.nickname ?? '我'
  addMessage(conversationId, {
    senderId: isSelf ? (currentUser?.userId ?? 'self') : friend.userId,
    senderName: isSelf ? selfName : friend.nickname,
    senderAvatar: isSelf ? selfName.slice(0, 1) : friend.avatarText,
    type: 'text',
    content,
    createdAt,
    isSelf
  })
}

/** 预置一个简单会话（seed 用） */
function seedSimpleConversation(
  id: string,
  friend: Friend,
  unreadCount: number,
  entries: [boolean, string, number][]
): void {
  const conversation = addConversation(id, friend, unreadCount)
  entries.forEach(([isSelf, content, createdAt]) => {
    addTextMessage(conversation.id, friend, isSelf, content, createdAt)
  })
}

interface FriendSeed {
  userId: string
  nickname: string
  avatarText: string
  signature: string
  letter: string
  wechatId: string
  region: string
  tags: string[]
}

/** 补齐好友资料页需要的默认字段 */
function makeFriend(seed: FriendSeed): Friend {
  return {
    ...seed,
    remark: seed.nickname,
    momentsPermission: '聊天、朋友圈、微信运动等',
    source: '通过搜索微信号添加',
    addedAt: '2024-06-16'
  }
}

/** 预置会话与消息，时间相对当前时刻，看起来像真实聊天记录 */
function seed(): void {
  const now = Date.now()
  idSeed = 0
  messages = {}
  conversations = []

  friends = [
    makeFriend({
      userId: '10001',
      nickname: '张伟',
      avatarText: '张',
      signature: '老地方见',
      letter: 'Z',
      wechatId: 'zhangwei_0712',
      region: '广东 深圳',
      tags: ['朋友']
    }),
    makeFriend({
      userId: '10002',
      nickname: '李娜',
      avatarText: '李',
      signature: '设计稿已更新',
      letter: 'L',
      wechatId: 'lina_design',
      region: '浙江 杭州',
      tags: ['同事']
    }),
    makeFriend({
      userId: '10003',
      nickname: '王芳',
      avatarText: '王',
      signature: '周末一起爬山',
      letter: 'W',
      wechatId: 'wangfang_88',
      region: '四川 成都',
      tags: ['朋友']
    }),
    makeFriend({
      userId: '10004',
      nickname: 'Friend',
      avatarText: '陈',
      signature: '出差中，消息晚上回',
      letter: 'C',
      wechatId: 'chenchen_0310',
      region: '上海',
      tags: ['同事']
    }),
    makeFriend({
      userId: '10005',
      nickname: '文件传输助手',
      avatarText: '文',
      signature: '在手机和电脑之间传文件',
      letter: 'W',
      wechatId: 'filehelper',
      region: '未知',
      tags: []
    })
  ]

  // 额外好友：配合更多会话让列表超出可视高度，便于查看滚动效果
  const [liu, zhou, wu, xu, ma, gao, lin, he, guo, song] = [
    makeFriend({
      userId: '10008',
      nickname: '刘洋',
      avatarText: '刘',
      signature: '周末打球',
      letter: 'L',
      wechatId: 'liuyang_07',
      region: '江苏 南京',
      tags: ['朋友']
    }),
    makeFriend({
      userId: '10009',
      nickname: '周婷',
      avatarText: '周',
      signature: '新项目上线中',
      letter: 'Z',
      wechatId: 'zhouting_pm',
      region: '北京',
      tags: ['同事']
    }),
    makeFriend({
      userId: '10010',
      nickname: '吴磊',
      avatarText: '吴',
      signature: '健身打卡第 100 天',
      letter: 'W',
      wechatId: 'wulei_fit',
      region: '广东 广州',
      tags: ['朋友']
    }),
    makeFriend({
      userId: '10011',
      nickname: '徐静',
      avatarText: '徐',
      signature: '咖啡续命',
      letter: 'X',
      wechatId: 'xujing_coffee',
      region: '浙江 杭州',
      tags: ['同事']
    }),
    makeFriend({
      userId: '10012',
      nickname: '马超',
      avatarText: '马',
      signature: '出差中',
      letter: 'M',
      wechatId: 'machao_01',
      region: '陕西 西安',
      tags: ['同事']
    }),
    makeFriend({
      userId: '10013',
      nickname: '高雪',
      avatarText: '高',
      signature: '养了一只猫',
      letter: 'G',
      wechatId: 'gaoxue_cat',
      region: '黑龙江 哈尔滨',
      tags: ['朋友']
    }),
    makeFriend({
      userId: '10014',
      nickname: '林峰',
      avatarText: '林',
      signature: '代码改变世界',
      letter: 'L',
      wechatId: 'linfeng_dev',
      region: '福建 厦门',
      tags: ['同事']
    }),
    makeFriend({
      userId: '10015',
      nickname: '何美',
      avatarText: '何',
      signature: '今天也要开心',
      letter: 'H',
      wechatId: 'hemei_happy',
      region: '湖南 长沙',
      tags: ['朋友']
    }),
    makeFriend({
      userId: '10016',
      nickname: '郭强',
      avatarText: '郭',
      signature: '在路上',
      letter: 'G',
      wechatId: 'guoqiang_road',
      region: '湖北 武汉',
      tags: ['朋友']
    }),
    makeFriend({
      userId: '10017',
      nickname: '宋佳',
      avatarText: '宋',
      signature: '追剧中',
      letter: 'S',
      wechatId: 'songjia_tv',
      region: '辽宁 沈阳',
      tags: ['朋友']
    })
  ]
  friends.push(liu, zhou, wu, xu, ma, gao, lin, he, guo, song)

  requests = [
    {
      id: 'r_1',
      fromUserId: '10006',
      nickname: '赵敏',
      avatarText: '赵',
      message: '我是赵敏，一起做项目吗？',
      status: 'pending',
      createdAt: now - 2 * HOUR
    },
    {
      id: 'r_2',
      fromUserId: '10007',
      nickname: '孙磊',
      avatarText: '孙',
      message: '孙磊，上次会议见过',
      status: 'pending',
      createdAt: now - DAY
    }
  ]

  const selfId = currentUser?.userId ?? 'self'
  const selfName = currentUser?.nickname ?? '我'
  const selfAvatar = selfName.slice(0, 1)

  // 张伟：预置多天聊天记录，便于查看消息区滚动 / 时间标签
  const zhang = addConversation('c_zhang', friends[0], 0)
  const zhangAnchorA = now - 2 * DAY - 6 * HOUR
  const zhangAnchorB = now - DAY - 10 * HOUR
  const zhangAnchorC = now - DAY - 2 * HOUR
  const zhangAnchorD = now - 5 * HOUR
  const zhangAnchorE = now - 3 * HOUR
  const zhangHistory: [boolean, string, number][] = [
    [false, '在吗？', zhangAnchorA],
    [true, '在的，怎么了', zhangAnchorA + 40_000],
    [false, '周末有空吗，一起去看个展', zhangAnchorA + 70_000],
    [true, '什么展？', zhangAnchorA + 105_000],
    [false, '光影艺术展，听说还不错', zhangAnchorA + 130_000],
    [true, '可以啊，周六还是周日？', zhangAnchorA + 3 * MINUTE],
    [false, '周六下午吧', zhangAnchorA + 3.5 * MINUTE],
    [true, '行，我看看时间', zhangAnchorA + 4 * MINUTE],
    [false, '票买好了，周六下午两点', zhangAnchorB],
    [true, '好，到时候见', zhangAnchorB + 50_000],
    [false, '看完展一起吃个饭', zhangAnchorB + 2 * MINUTE],
    [true, '没问题，附近有家不错的面馆', zhangAnchorB + 2.5 * MINUTE],
    [false, '就那家吧，我记得味道挺好', zhangAnchorB + 3.2 * MINUTE],
    [true, '对了，展馆在几楼来着', zhangAnchorC],
    [false, '三楼，进门右转', zhangAnchorC + MINUTE],
    [true, '收到', zhangAnchorC + 1.6 * MINUTE],
    [false, '你几点出发？', zhangAnchorD],
    [true, '一点半左右', zhangAnchorD + 45_000],
    [false, '那正好，我一点四十到', zhangAnchorD + 100_000],
    [true, '好，到了发我', zhangAnchorD + 140_000],
    [false, '对了，你上次说的那家咖啡店叫什么', zhangAnchorE],
    [true, '转角咖啡，就在展馆对面', zhangAnchorE + 55_000],
    [false, '行，看完展去坐坐', zhangAnchorE + 2 * MINUTE],
    [true, '可以，他家手冲不错', zhangAnchorE + 2.7 * MINUTE],
    [false, '那就这么定了 👍', zhangAnchorE + 3.4 * MINUTE],
    [true, '👌', zhangAnchorE + 3.9 * MINUTE]
  ]
  zhangHistory.forEach(([isSelf, content, createdAt]) => {
    addTextMessage(zhang.id, friends[0], isSelf, content, createdAt)
  })

  // 张伟：今天（最新会话，排在最上面）
  addMessage(zhang.id, {
    senderId: '10001',
    senderName: '张伟',
    senderAvatar: '张',
    type: 'text',
    content: '晚上一起吃饭？',
    createdAt: now - 22 * MINUTE,
    isSelf: false
  })
  addMessage(zhang.id, {
    senderId: selfId,
    senderName: selfName,
    senderAvatar: selfAvatar,
    type: 'text',
    content: '好啊，老地方？',
    createdAt: now - 20 * MINUTE,
    isSelf: true
  })
  addMessage(zhang.id, {
    senderId: '10001',
    senderName: '张伟',
    senderAvatar: '张',
    type: 'text',
    content: '对，七点见',
    createdAt: now - 16 * MINUTE,
    isSelf: false
  })
  addMessage(zhang.id, {
    senderId: '10001',
    senderName: '张伟',
    senderAvatar: '张',
    type: 'text',
    content: '好的，明天见 👋',
    createdAt: now - 14 * MINUTE,
    isSelf: false
  })

  // 李娜：2 条未读，包含一条图片消息
  const li = addConversation('c_li', friends[1], 2)
  addMessage(li.id, {
    senderId: selfId,
    senderName: selfName,
    senderAvatar: selfAvatar,
    type: 'text',
    content: '设计稿什么时候能出一版？',
    createdAt: now - 2 * HOUR,
    isSelf: true
  })
  addMessage(li.id, {
    senderId: '10002',
    senderName: '李娜',
    senderAvatar: '李',
    type: 'text',
    content: '今天晚上给你',
    createdAt: now - 110 * MINUTE,
    isSelf: false
  })
  addMessage(li.id, {
    senderId: '10002',
    senderName: '李娜',
    senderAvatar: '李',
    type: 'image',
    content: '设计稿.png',
    imageUrl: DEMO_IMAGE,
    createdAt: now - 27 * MINUTE,
    isSelf: false
  })
  addMessage(li.id, {
    senderId: '10002',
    senderName: '李娜',
    senderAvatar: '李',
    type: 'text',
    content: '新的设计稿我发你了',
    createdAt: now - 25 * MINUTE,
    isSelf: false
  })

  // 王芳：昨天
  const wang = addConversation('c_wang', friends[2], 0)
  addMessage(wang.id, {
    senderId: '10003',
    senderName: '王芳',
    senderAvatar: '王',
    type: 'text',
    content: '周末去爬山吗',
    createdAt: now - DAY - 5 * HOUR,
    isSelf: false
  })
  addMessage(wang.id, {
    senderId: selfId,
    senderName: selfName,
    senderAvatar: selfAvatar,
    type: 'text',
    content: '去！几点集合',
    createdAt: now - DAY - 4.9 * HOUR,
    isSelf: true
  })
  addMessage(wang.id, {
    senderId: '10003',
    senderName: '王芳',
    senderAvatar: '王',
    type: 'text',
    content: '周末爬山记得带水',
    createdAt: now - DAY - 4.8 * HOUR,
    isSelf: false
  })

  // 陈晨：三天前，包含一条文件消息
  const chen = addConversation('c_chen', friends[3], 0)
  addMessage(chen.id, {
    senderId: selfId,
    senderName: selfName,
    senderAvatar: selfAvatar,
    type: 'text',
    content: '方案我改完了',
    createdAt: now - 3 * DAY - HOUR,
    isSelf: true
  })
  addMessage(chen.id, {
    senderId: '10004',
    senderName: '陈晨',
    senderAvatar: '陈',
    type: 'file',
    content: '季度方案.pdf',
    fileName: '季度方案.pdf',
    fileSize: 1_258_291,
    createdAt: now - 3 * DAY - 10 * MINUTE,
    isSelf: false
  })
  addMessage(chen.id, {
    senderId: '10004',
    senderName: '陈晨',
    senderAvatar: '陈',
    type: 'text',
    content: '我先忙，晚点聊',
    createdAt: now - 3 * DAY,
    isSelf: false
  })

  // 文件传输助手：只有一条系统提示
  const helper = addConversation('c_helper', friends[4], 0)
  addMessage(helper.id, {
    senderId: '10005',
    senderName: '文件传输助手',
    senderAvatar: '文',
    type: 'system',
    content: '你可以把文件发送到这里，方便在手机和电脑之间传输。',
    createdAt: now - 7 * DAY,
    isSelf: false
  })

  // 更多会话：让列表超出可视高度，便于查看滚动效果
  seedSimpleConversation('c_zhou', zhou, 105, [
    [true, '方案初稿发你了，有空看一下', now - 50 * MINUTE],
    [false, '方案我看完了，有几个地方想跟你确认一下', now - 18 * MINUTE]
  ])
  seedSimpleConversation('c_liu', liu, 3, [
    [true, '周六还打球吗', now - 70 * MINUTE],
    [false, '打啊，下午三点老地方球馆', now - 55 * MINUTE]
  ])
  seedSimpleConversation('c_wu', wu, 1, [
    [true, '明天早上七点？', now - 3.4 * HOUR],
    [false, '明天一起跑步吗', now - 3 * HOUR]
  ])
  seedSimpleConversation('c_xu', xu, 0, [
    [false, '楼下新开了家咖啡店', now - DAY - 2.5 * HOUR],
    [true, '味道怎么样？', now - DAY - 2.4 * HOUR],
    [false, '拿铁不错，改天试试', now - DAY - 2.3 * HOUR]
  ])
  seedSimpleConversation('c_ma', ma, 2, [
    [false, '资料已发你邮箱，查收一下', now - DAY - 8 * HOUR],
    [false, '有问题随时问我', now - DAY - 7.9 * HOUR]
  ])
  seedSimpleConversation('c_gao', gao, 0, [
    [true, '你家猫最近怎么样', now - 2 * DAY - 3.3 * HOUR],
    [false, '又胖了两斤哈哈', now - 2 * DAY - 3.2 * HOUR]
  ])
  seedSimpleConversation('c_lin', lin, 0, [
    [false, 'PR 我帮你 review 了一下', now - 4 * DAY - HOUR],
    [true, '感谢，我改完再提', now - 4 * DAY - 0.9 * HOUR]
  ])
  seedSimpleConversation('c_he', he, 0, [
    [false, '下次聚一下呀', now - 5 * DAY - 2 * HOUR],
    [true, '好呀，有空约', now - 5 * DAY - 1.9 * HOUR]
  ])
  seedSimpleConversation('c_guo', guo, 0, [[false, '到了跟你说', now - 9 * DAY]])
  seedSimpleConversation('c_song', song, 0, [
    [true, '最近在追什么剧？', now - 15 * DAY],
    [false, '在追一部悬疑剧，超好看', now - 15 * DAY + 3 * MINUTE]
  ])
}

function ensureUser(user: MockUser): void {
  if (initialized && currentUser?.userId === user.userId) return
  currentUser = { ...user }
  seed()
  initialized = true
}

const REPLY_POOL: Record<string, string[]> = {
  '10001': ['收到，我看看', '好，没问题', '哈哈，确实', '稍等，我确认一下'],
  '10002': ['好的，我调整一下', '这个想法不错', '我看看设计稿', '👌'],
  '10003': ['记得带水哈哈', '周末见', '好嘞'],
  '10004': ['好的，晚点回你', '收到']
}

/** 模拟对方看到消息后回复 */
function scheduleReply(conversationId: string, requestType: MessageType): void {
  const conversation = conversations.find((item) => item.id === conversationId)
  // 文件传输助手不会回复
  if (!conversation || conversation.peerId === null || conversation.peerId === '10005') return
  const friend = friends.find((item) => item.userId === conversation.peerId)
  if (!friend) return

  const pool = REPLY_POOL[friend.userId] ?? ['收到']
  const content =
    requestType === 'image'
      ? '图片收到啦 👍'
      : requestType === 'file'
        ? '文件收到，我稍后看'
        : pool[Math.floor(Math.random() * pool.length)]
  const gen = generation

  setTimeout(
    () => {
      if (gen !== generation) return
      const reply = addMessage(conversationId, {
        senderId: friend.userId,
        senderName: friend.nickname,
        senderAvatar: friend.avatarText,
        type: 'text',
        content,
        createdAt: Date.now(),
        isSelf: false
      })
      emit({ type: 'message', message: { ...reply } })
    },
    900 + Math.floor(Math.random() * 900)
  )
}

/** 拉取会话 / 好友 / 申请全量快照 */
export async function fetchSnapshot(user: MockUser): Promise<ChatSnapshot> {
  ensureUser(user)
  await delay(200)
  return {
    conversations: conversations.map((item) => ({ ...item })).sort(byTimeDesc),
    friends: friends.map((item) => ({ ...item })),
    requests: requests.map((item) => ({ ...item }))
  }
}

/** 拉取某个会话的全部消息 */
export async function fetchMessages(conversationId: string): Promise<ChatMessage[]> {
  await delay(120)
  const list = messages[conversationId] ?? []
  return list.map((item) => ({ ...item }))
}

/** 发送消息；成功后会安排一次模拟回复 */
export async function sendMessage(input: SendMessageInput): Promise<ChatMessage> {
  await delay(180)
  const conversation = conversations.find((item) => item.id === input.conversationId)
  if (!conversation) {
    throw new Error('会话不存在')
  }

  const message = addMessage(input.conversationId, {
    senderId: currentUser?.userId ?? 'self',
    senderName: currentUser?.nickname ?? '我',
    senderAvatar: (currentUser?.nickname ?? '我').slice(0, 1),
    type: input.type,
    content: input.content,
    imageUrl: input.imageUrl ?? null,
    fileUrl: input.fileUrl ?? null,
    fileName: input.fileName ?? null,
    fileSize: input.fileSize ?? null,
    createdAt: Date.now(),
    isSelf: true
  })
  scheduleReply(input.conversationId, input.type)
  return { ...message }
}

/** 打开会话后清除未读 */
export async function markRead(conversationId: string): Promise<void> {
  await delay(60)
  const conversation = conversations.find((item) => item.id === conversationId)
  if (conversation) conversation.unreadCount = 0
}

/** 接受 / 拒绝好友申请 */
export async function handleFriendRequest(
  id: string,
  accept: boolean
): Promise<HandleRequestResult> {
  await delay(220)
  const request = requests.find((item) => item.id === id)
  if (!request) {
    throw new Error('好友申请不存在')
  }
  request.status = accept ? 'accepted' : 'rejected'
  if (!accept) {
    return { request: { ...request }, friend: null, conversation: null }
  }

  let friend = friends.find((item) => item.userId === request.fromUserId)
  if (!friend) {
    const firstChar = request.nickname.slice(0, 1)
    friend = {
      userId: request.fromUserId,
      nickname: request.nickname,
      avatarText: request.avatarText,
      signature: '',
      letter: /[A-Za-z]/.test(firstChar) ? firstChar.toUpperCase() : '#',
      wechatId: `wxid_${request.fromUserId}`,
      region: '未知',
      remark: request.nickname,
      tags: [],
      momentsPermission: '聊天、朋友圈、微信运动等',
      source: '通过搜索微信号添加',
      addedAt: new Date().toISOString().slice(0, 10)
    }
    friends.push(friend)
  }

  const existing = conversations.find((item) => item.peerId === friend?.userId)
  if (existing) {
    return {
      request: { ...request },
      friend: { ...friend },
      conversation: { ...existing }
    }
  }

  const conversation: Conversation = {
    id: nextId('conv'),
    type: 'single',
    peerId: friend.userId,
    title: friend.nickname,
    avatarText: friend.avatarText,
    lastMessage: '',
    lastMessageTime: Date.now(),
    unreadCount: 0,
    draft: ''
  }
  conversations.push(conversation)
  messages[conversation.id] = []
  addMessage(conversation.id, {
    senderId: currentUser?.userId ?? 'self',
    senderName: '系统',
    senderAvatar: '系',
    type: 'system',
    content: `你已添加了${friend.nickname}，现在可以开始聊天了。`,
    createdAt: Date.now(),
    isSelf: false
  })

  // 新好友打个招呼，演示新会话的实时推送
  const gen = generation
  const conversationId = conversation.id
  const newFriend = friend
  setTimeout(() => {
    if (gen !== generation) return
    const greeting = addMessage(conversationId, {
      senderId: newFriend.userId,
      senderName: newFriend.nickname,
      senderAvatar: newFriend.avatarText,
      type: 'text',
      content: '你好，很高兴认识你！',
      createdAt: Date.now(),
      isSelf: false
    })
    emit({ type: 'message', message: { ...greeting } })
  }, 1200)

  return {
    request: { ...request },
    friend: { ...friend },
    conversation: { ...conversation }
  }
}

/** 订阅推送事件，返回取消订阅函数 */
export function subscribe(handler: (event: ChatEvent) => void): () => void {
  listeners.add(handler)
  return () => {
    listeners.delete(handler)
  }
}

/** 退出登录时清空 mock，避免下一个账号看到上一个账号的聊天 */
export function reset(): void {
  generation += 1
  initialized = false
  currentUser = null
  conversations = []
  messages = {}
  friends = []
  requests = []
}
