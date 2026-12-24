# 聊天输入框改造：富文本编辑器 + 主进程 SQLite 本地草稿

## Context

当前 `MessageInput.tsx` 是普通 textarea，选图片/文件后立即发送；草稿只有内存里的文本，退出登录即丢。目标形态参照微信：

1. 输入框改为真富文本编辑器（`contenteditable`）：图片/文件选中后作为原子节点插入输入框，与文字按光标位置混排、可单独删除，不立即发送。
2. 点击发送 / Enter 时按编辑器内容顺序发送：连续文本合并为一条 text 消息，每个附件一条 image/file 消息（现有接口一条消息只能是一种类型），顺序即消息顺序。
3. 草稿（文本 + 待发送附件）按会话存本地、不过期；切会话、退出登录、重启应用都还在，不同账号隔离。会话列表仍用 `conversation.draft` 显示 `[草稿] 文本[图片]...`。
4. 视频等非图片文件按 file 消息处理，不新增消息类型。
5. 本地存储走微信思路：**Electron 主进程用 better-sqlite3 管理本地 SQLite 数据库**，附件/媒体作为文件存 `userData/media/` 目录、数据库只存元数据和相对路径。本次落地 SQLite 基建 + 草稿表，消息/会话/联系人表结构预留，后端接口就绪后再接入缓存同步。

## 依赖与构建

- `package.json`：`dependencies` 增加 `better-sqlite3`；`devDependencies` 增加 `@types/better-sqlite3`；`scripts` 增加 `"postinstall": "electron-builder install-app-deps"`，让原生模块按 Electron ABI 重建（better-sqlite3 可能需要 VS Build Tools，若没有预编译包）。
- `electron.vite.config.ts` 的主进程已使用 `externalizeDepsPlugin()`，dependencies 会被 externalize，无需额外配置。
- electron-builder 默认会处理原生模块打包（asar unpack）；确认 `electron-builder` 配置无遗漏即可。

## 数据模型（新增 `src/renderer/src/lib/draft/model.ts`，纯函数无 DOM 依赖）

- `DraftAttachment`：`id`、`kind: 'image' | 'file'`（`mimeType.startsWith('image/')` 算 image）、`name`、`size`、`mimeType`、`path`（相对 `userData/media` 的路径，如 `drafts/<userId>/<id>.<ext>`；新建但尚未落盘时可为空字符串）。
- `DraftBlock`：`{ type: 'text'; text: string }` | `{ type: 'attachment'; attachment: DraftAttachment }`。
- `SendBlock`：`{ type: 'text'; text: string }` | `{ type: 'image' | 'file'; file: File }`。
- 纯函数：
  - `buildDraftPreview(blocks)`：按顺序拼文本原样 + 图片 `[图片]` + 文件 `[文件]`/文件名，换行压空格并截断；
  - `hasSendableContent(blocks)`：有附件或有非空文本（控制发送按钮）；
  - `hasDraftContent(blocks)`：有附件或任意非空文本节点（决定保存还是删除记录）；
  - `toSendBlocks(blocks, loadFile)`：合并相邻文本、trim、丢空文本，附件通过回调取得 File（新选的直接有内存 File，从磁盘恢复的走 IPC 读字节重建）。

## 主进程 SQLite 与 IPC

### 新增 `src/main/db.ts`
- `initDatabase()`：`app.getPath('userData')/wechat.db` 打开 DB（`better-sqlite3`），启用 `journal_mode = WAL`、`foreign_keys = ON`；用 `PRAGMA user_version` 做迁移，迁移函数数组逐版本执行。
- v1 表结构（后续消息/会话/联系人表在这里追加迁移）：
  ```sql
  CREATE TABLE drafts (
    user_id TEXT NOT NULL,
    conversation_id TEXT NOT NULL,
    blocks_json TEXT NOT NULL,
    preview TEXT NOT NULL DEFAULT '',
    updated_at INTEGER NOT NULL,
    PRIMARY KEY (user_id, conversation_id)
  );
  CREATE INDEX idx_drafts_user ON drafts(user_id);
  ```
- 草稿附件文件目录：`userData/media/drafts/<userId>/`，写文件前确保目录存在；所有相对路径做 `resolve` 后必须仍在 `media` 根目录内，防止路径穿越。
- `registerDraftIpcHandlers()`（在 `app.whenReady()` 里、`createWindow()` 前调用，`before-quit` 关闭 DB）：
  - `drafts:save-attachment`（userId, id, ext, bytes: Uint8Array）→ 写文件、返回相对路径；
  - `drafts:read-attachment`（relPath）→ `Uint8Array`（发送时重建 File）；
  - `drafts:remove-attachment`（relPath）→ 删除文件（忽略不存在）；
  - `drafts:save`（userId, conversationId, blocksJson, preview）→ upsert；
  - `drafts:load`（userId, conversationId）→ `{ blocksJson, preview } | null`；
  - `drafts:delete`（userId, conversationId）→ 删除记录并解析 blocksJson 删掉对应附件文件；
  - `drafts:list-previews`（userId）→ `Array<{ conversationId, preview }>`；
  - 所有 handler 对路径校验、JSON 解析失败返回 null，不让主进程崩溃。
- 自定义协议 `wechat-media`（`protocol.handle`，在 ready 后注册）：把 `wechat-media://<相对路径>` 映射到 `media/` 下的文件并校验路径，供草稿图片预览和后续聊天媒体复用；渲染进程 `index.html` CSP 的 `img-src` 增加 `blob: wechat-media:`（`blob:` 也供新选图片即时预览和发送侧临时消息使用）。

### `src/preload/index.ts`
- `api` 增加 `drafts` 命名空间，逐项 `ipcRenderer.invoke` 对应上述 channel，返回类型明确（`Uint8Array` 经 IPC 结构化克隆为 `Uint8Array`）。

### 新增 `src/renderer/src/api/drafts.ts`
- 封装 `window.api.drafts`，转为 Promise，并在 renderer 侧补类型：`StoredDraft`、`listDraftPreviews(userId)`、`loadDraft(userId, conversationId)`、`saveDraft(userId, conversationId, blocks, preview)`、`deleteDraft(userId, conversationId)`、`saveDraftAttachment(...)`、`readDraftAttachment(path)`、`removeDraftAttachment(path)`。失败捕获后返回空/undefined，退化为仅内存草稿，不阻塞输入。

### 保存调度（同文件或独立 `lib/draft/repository.ts`）
- `scheduleDraftSave`：约 300ms 防抖，输入法组合中延后；`flushDraft`：取消防抖立即入队保存；`deleteDraftNow`：取消定时器并立即删除。
- 按 `[userId, conversationId]` 维护模块级串行队列 `Map<key, Promise>`；`loadDraft` 先 `await` 该 key 队列再读，避免「切走立刻切回」「发送删除 vs 旧防抖保存」互相覆盖。
- 触发时机：输入/增删附件/换行/粘贴 → 立即 `setDraft` 更新预览并防抖保存；切会话/卸载 → 取消定时器、保存或删除当前快照后清理 DOM 与 URL；失焦、`visibilitychange` hidden、`pagehide`、`beforeunload` → 尽量 flush；发送 → 取消定时器、入队删除；`useChatStore.reset()` 只清内存，不删 SQLite。

## 富文本编辑器（新增 `RichInput.tsx` + `richInputDom.ts`）

### React 隔离
- contenteditable 根节点在 JSX 中**不写 React children**，只挂 ref；行/文本/附件节点全部命令式创建，React 重渲染（拖高度、按钮态）不会碰编辑器内部 DOM。
- 原生事件（`keydown`/`beforeinput`/`input`/`compositionstart/end`/`paste`/`drop`/`dragstart` + `document` 的 `selectionchange`）在 `useEffect` 绑定，回调存 ref；placeholder 是外部绝对定位兄弟节点，由 `isEmpty` 控制。

### DOM 约定
- 根节点下每行一个 `<div data-editor-line>`，行内只有文本节点和附件原子节点；空行放一个 `<br>` 占位；换行 = 新建行 div（Shift+Enter 与粘贴多行自己实现）。
- 附件原子 `<span contenteditable="false" draggable="false" data-atom data-atom-id data-kind>`，inline-block：
  - 图片：`<img src="blob:...">`（新选时）或 `wechat-media://...`（从 SQLite 恢复）缩略图；
  - 文件：扩展名色块（复用 `format.ts` 的 `fileExtension`、`formatFileSize`）+ 文件名 + 大小；
  - 右上角 `<button data-atom-remove>` 删除按钮；动态文字只用 `textContent`。
- 选文件插入流程：`file.arrayBuffer()` → IPC `drafts:save-attachment` 落盘并拿到 `path` → 写入内存 `attachments: Map<id, { record, file?: File, url }>`（新选保留 File 便于发送，objectURL 供缩略图；图片也可以用 blob URL）→ 插入原子节点。删除附件时删节点、revoke URL、调用 `removeDraftAttachment` 删磁盘文件。

### 序列化 / 恢复
- `serializeEditor(root, attachments)`：按行扫描顶层节点；行内递归：遇 `[data-atom]` 取 id 直接产出附件块（不进入子节点，避免把删除按钮文字当文本）；文本节点清理零宽字符/`&nbsp;`；`<br>` 行内算换行、行尾占位忽略；其他行内标签拆包；行间补 `\n`；连续文本合并成 text 块、附件切分文本块。
- `hydrateEditor(root, blocks, attachments, makeUrl)`：`replaceChildren()` 后逐块创建，不使用 `innerHTML`；文本按 `\n` 拆行、`createTextNode`；附件 `createAtomElement`（url 用 `wechat-media://` + path）；空行补 `<br>`、至少一行；根节点 `white-space: pre-wrap; overflow-wrap: anywhere`。

### 交互
- 光标：`selectionchange`/`keyup`/`mouseup`/`input` 时保存 `Range.cloneRange()`；工具栏与隐藏 input 打开前显式保存；恢复时校验 range 仍在 root 内，否则退到文末。工具栏/删除按钮 `mousedown` 时 `preventDefault()` 防抢焦点。
- 插入附件：`range.deleteContents()` → `insertNode(atom)` → 光标放到 atom 后；多选按顺序插入；`input.value` 立即清空允许重复选同一文件。
- Enter：非输入法组合时 `preventDefault` 提交；Shift+Enter 自己拆行（`extractContents` 到新行 div）；组合判断 `event.isComposing || keyCode === 229 || composingRef.current`，组合期间不改 DOM、不保存。
- 删除附件：× 按钮移除节点并 revoke URL；Backspace/Delete 在 `beforeinput` 检测光标同侧紧邻原子并整块删除（行首/行尾跨行合并交给原生后同步清理已消失的附件）；所有程序化改动后主动 `syncFromDom()`（更新块、按钮态、预览、保存）。
- 粘贴：只取 `text/plain` 多行插入；`clipboardData.files`（如截图）按附件插入；忽略 HTML。
- 拖放：`dragover`/`drop`/`dragstart` 一律阻止。
- 原生撤销可能恢复已删除原子/失效 URL：拦截 Ctrl/Cmd+Z、Ctrl/Cmd+Shift+Z、Ctrl/Cmd+Y 及 `beforeinput` 的 `historyUndo/historyRedo`。
- objectURL：新选文件/粘贴图片创建；删除附件、发送清空、切会话清空、卸载、取消加载时 revoke；从 SQLite 恢复的图片不创建 blob URL，直接用 `wechat-media://`。

### 切换会话与加载竞态（`MessageInput.tsx`）
- `useEffect([activeId, currentUserId])` + `boundKeyRef` 记录当前已加载绑定的 key；渲染时若 `activeId !== boundKeyRef` 立即 `contentEditable=false` 显示加载态。
- 旧 key 清理只在已绑定时保存/删除，未加载完成不能写空快照；新加载带 cancelled 标记，过期丢弃；读取出错按空草稿处理并恢复可编辑；加载成功后 `hydrateEditor`、回填预览 `setDraft`、设 `boundKeyRef`。

### `stores/chat.ts` 的 `init`
- 并行调用 `chatApi.initializeChat(user)` 与 `listDraftPreviews(user.userId)`；仍用 `initToken` 丢弃过期结果；把预览合并进 `conversation.draft`，登录后会话列表直接显示 `[草稿] ...`；不在当前会话快照里的旧草稿忽略不删。

## 发送改造

- `ChatState` 删除 `sendText`、`sendFiles`（全项目仅 MessageInput 使用），新增 `sendBlocks(conversationId: string, blocks: SendBlock[]): Promise<void>`，显式传 conversationId 防止发送中切会话串会话。
- `sendBlocks`：
  1. 校验会话、currentUserId、非空 blocks，捕获 `initToken` 与发送者信息；
  2. 先按块顺序一次性插入全部临时消息（`createdAt = base + index`），文件块此时创建发送侧 blob URL；
  3. `for...of` 逐条 `await chatApi.sendMessage`，不用 `Promise.all`，保证落库顺序；
  4. 单条失败只标 `failed` 继续后面的；每次 await 后检查 `initToken`，切号/登出则丢弃；
  5. 抽取内部辅助构造临时消息与提交单条，复用 `upsertLocal` / `replaceLocal` / `markLocalFailed`。
- 顺带修 `replaceLocal`：批量场景保存成功后若再调 `upsertLocal` 会把会话摘要回退到第一条；改为只原地替换消息列表，不重算摘要（摘要由插入临时消息与推送更新）。
- `MessageInput` 提交：`getBlocks()` → `toSendBlocks` → 空则返回 → 记住 conversationId → 清空编辑器/revoke 编辑器 URL → `setDraft(id,'')` → `deleteDraftNow` → `sendBlocks`。多次 `sendBlocks` 用 ref 链串联保证跨批顺序。
- 工具栏选图片/文件改为 `editorRef.current.insertFiles(files)`，不再立即发送。

## 其他必须修改

- `src/renderer/index.html`：CSP 的 `img-src` 增加 `blob: wechat-media:`（当前 `'self' data: https:`），否则新选图片预览、发送侧临时图片与草稿恢复的图片都会被拦截。
- `ConversationList.tsx`、`ChatWindow.tsx`、`MessageBubble.tsx`、`chatTypes.ts`、`api/chat.ts`、mock 不需要改。

## 验证

1. Node 20.19：安装依赖并确认原生模块重建成功（启动 Electron 不报 ABI 错误）；`prettier --check`、`npm run typecheck`、lint.bat。
2. 启动应用手动验证：
   - 编辑器：输入文字、选图片/文件插入（inline 缩略图/文件卡片在光标处，按顺序）；× 删除、Backspace/Delete 删原子；Shift+Enter 换行、Enter 发送、中文输入法组字中 Enter 不发送；粘贴纯文本/截图；拖入 HTML 被阻止。
   - 发送：构造「文本+图片+文件+文本」→ 临时气泡按顺序立即出现，最终消息顺序与编辑器一致，摘要正确；图片正常显示。
   - 草稿：输入+附件后切会话再切回、切通讯录再回来、退出登录再登录、重启应用，文本/附件顺序/缩略图都恢复；会话列表显示 `[草稿] 文本[图片]...`；换账号互不可见；快速 A→B→A 不丢不串；发送后草稿立即清空且不被旧防抖写回。
   - 本地文件：`%APPDATA%/wechat-ui/wechat.db` 存在且 drafts 表有行；`media/drafts/<userId>/` 下有对应附件文件；删除/发送后文件和记录被清理。
