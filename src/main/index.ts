// 从 electron 主进程模块导入：app（应用生命周期）、BrowserWindow（窗口）、ipcMain（IPC 服务端）、nativeTheme（原生主题）、screen（屏幕信息）、shell（系统外壳）
import { app, BrowserWindow, ipcMain, nativeTheme, screen, shell } from 'electron'
// 用于生成设备唯一标识
import { randomUUID } from 'node:crypto'
// 用于读写设备标识文件
import { readFile, writeFile } from 'node:fs/promises'
// 从 Node.js 标准库导入路径拼接工具
import { join } from 'path'

// 窗口初始尺寸相对屏幕工作区的比例：以 1920×1080 屏幕上微信的 1008×735 为基准
// （1080p 屏幕去掉任务栏后的工作区高度约 1040，735/1040 ≈ 0.707）
const WINDOW_WIDTH_RATIO = 1008 / 1920
const WINDOW_HEIGHT_RATIO = 735 / 1032
// 初始窗口尺寸上下限（像素），避免小屏过窄或大屏过度拉伸
const INITIAL_MIN_WIDTH = 720
const INITIAL_MIN_HEIGHT = 520
const INITIAL_MAX_WIDTH = 1280
const INITIAL_MAX_HEIGHT = 900
// 窗口手动缩小的最小宽度（导航栏 60 + 侧栏最小 60 + 聊天区最小 364 + 聊天区右边距 5.2，向上取整）
const MIN_WINDOW_WIDTH = 490

// 按当前主屏工作区大小计算窗口初始尺寸（screen 只能在 app ready 之后调用）
function getInitialWindowSize(): { width: number; height: number } {
  // 工作区尺寸为 DIP（自动跟随系统缩放），且不含任务栏
  const { width: areaWidth, height: areaHeight } = screen.getPrimaryDisplay().workAreaSize
  // 按比例缩放后夹在上下限内，且不超过工作区可用区域
  const width = Math.min(
    areaWidth,
    Math.max(
      INITIAL_MIN_WIDTH,
      Math.min(INITIAL_MAX_WIDTH, Math.round(areaWidth * WINDOW_WIDTH_RATIO))
    )
  )
  const height = Math.min(
    areaHeight,
    Math.max(
      INITIAL_MIN_HEIGHT,
      Math.min(INITIAL_MAX_HEIGHT, Math.round(areaHeight * WINDOW_HEIGHT_RATIO))
    )
  )
  return { width, height }
}

// 切换窗口置顶并通知渲染进程同步图标状态（渲染进程可能由双击标题栏等系统操作间接触发）
function setAlwaysOnTop(target: BrowserWindow, next: boolean): void {
  if (target.isAlwaysOnTop() === next) {
    return
  }
  target.setAlwaysOnTop(next)
  target.webContents.send('window:always-on-top-changed', next)
}

// 注册所有 IPC 处理器，供渲染进程通过 preload 暴露的 window.api 调用
function registerIpcHandlers(): void {
  // 处理器：最小化窗口（最小化前自动取消置顶）
  ipcMain.handle('window:minimize', (event) => {
    // 根据触发事件找到所属窗口，存在则取消置顶并最小化
    const target = BrowserWindow.fromWebContents(event.sender)
    if (!target) {
      return
    }
    setAlwaysOnTop(target, false)
    target.minimize()
  })

  // 处理器：切换最大化 / 还原，返回操作后的状态（true = 已最大化）
  ipcMain.handle('window:toggle-maximize', (event): boolean => {
    // 根据触发事件找到所属窗口
    const target = BrowserWindow.fromWebContents(event.sender)
    // 找不到窗口时直接返回未最大化
    if (!target) {
      return false
    }
    // 最大化 / 还原前自动取消置顶
    setAlwaysOnTop(target, false)
    // 如果当前已最大化，则还原窗口
    if (target.isMaximized()) {
      // 还原为普通窗口
      target.unmaximize()
      // 返回还原后的状态
      return false
    }
    // 否则执行最大化
    target.maximize()
    // 返回最大化后的状态
    return true
  })

  // 处理器：切换窗口置顶（状态变化通过 window:always-on-top-changed 通知渲染层）
  ipcMain.handle('window:toggle-always-on-top', (event): void => {
    // 根据触发事件找到所属窗口
    const target = BrowserWindow.fromWebContents(event.sender)
    // 找不到窗口或已最大化（最大化状态下不允许置顶）时忽略
    if (!target || target.isMaximized()) {
      return
    }
    // 切换置顶状态
    setAlwaysOnTop(target, !target.isAlwaysOnTop())
  })

  // 处理器：关闭窗口
  ipcMain.handle('window:close', (event) => {
    // 根据触发事件找到所属窗口，存在则关闭
    BrowserWindow.fromWebContents(event.sender)?.close()
  })

  // 处理器：调整窗口宽度（拖拽会话列表拖拽条超出极限时仍继续拖，推拉主窗口）
  ipcMain.handle('window:set-width', (event, rawWidth: number): void => {
    // 根据触发事件找到所属窗口
    const target = BrowserWindow.fromWebContents(event.sender)
    // 找不到窗口、已最大化（应保持最大化）或参数非法时忽略
    if (!target || target.isMaximized() || !Number.isFinite(rawWidth)) {
      return
    }
    // 当前窗口边界与所在屏幕的工作区
    const bounds = target.getBounds()
    const { workArea } = screen.getDisplayMatching(bounds)
    // 窗口左边固定不动，宽度最多延伸到工作区右边缘（贴边后继续拖无效，不向左扩展）
    const maxWidth = workArea.x + workArea.width - bounds.x
    const width = Math.max(MIN_WINDOW_WIDTH, Math.min(Math.round(rawWidth), maxWidth))
    target.setBounds({ x: bounds.x, y: bounds.y, width, height: bounds.height })
  })

  // 处理器：同步窗口的 DWM 亚克力明暗，返回实际解析结果（true = 深色）
  // 浅色模式下必须把原生主题切成 light，Acrylic 才会以浅色绘制并透出背景
  ipcMain.handle('theme:set-source', (_event, mode: 'system' | 'light' | 'dark'): boolean => {
    nativeTheme.themeSource = mode
    return nativeTheme.shouldUseDarkColors
  })

  // 处理器：获取设备唯一标识
  // 持久化在主进程 userData 目录，清理渲染进程 storage 或切换 origin 都不会改变
  ipcMain.handle('device:get-id', async (): Promise<string> => {
    // 设备标识文件路径：%APPDATA%/<应用名>/device-id
    const file = join(app.getPath('userData'), 'device-id')
    try {
      // 已存在则直接复用
      const saved = (await readFile(file, 'utf-8')).trim()
      if (saved) {
        return saved
      }
    } catch {
      // 读取失败说明是首次启动，继续走生成逻辑
    }
    // 首次启动生成 UUID 并落盘，后续登录始终复用同一标识
    const deviceId = randomUUID()
    await writeFile(file, deviceId, 'utf-8')
    return deviceId
  })
}

// 创建主窗口并完成加载
function createWindow(): void {
  // 开发环境使用项目内的官方图标；打包后由可执行文件自带图标负责
  const windowIcon = app.isPackaged ? undefined : join(__dirname, '../../resources/icon.png')
  // 按当前屏幕工作区计算窗口初始宽高
  const { width, height } = getInitialWindowSize()
  // 实例化无边框主窗口，初始隐藏，等页面就绪后再显示，避免白屏闪烁
  const mainWindow = new BrowserWindow({
    // 窗口初始宽度（像素）
    width,
    // 窗口初始高度（像素）
    height,
    // 窗口最小宽度，防止拖得太窄导致布局错乱
    minWidth: MIN_WINDOW_WIDTH,
    // 窗口最小高度
    minHeight: 444,
    // 窗口图标（任务栏 / Alt+Tab 显示）
    icon: windowIcon,
    // 使用无边框模式，标题栏由渲染进程自绘（见 TitleBar 组件）
    frame: false,
    // 创建时不立即显示
    show: false,
    // 窗口底色透明，让 Windows 11 系统 Acrylic 材质透过页面透明区域显示
    // 注意不要同时设置 transparent: true：Electron 31 的透明窗口会丢失 WS_THICKFRAME，
    // 导致无法拖拽边框缩放；只保留透明底色 + 背景材质即可透出 Acrylic 且窗口可缩放
    backgroundColor: '#00000000',
    // 系统绘制的亚克力背景（Windows 11 22H2+，其他平台自动忽略）
    backgroundMaterial: 'acrylic',
    // 窗口的 Web 相关配置
    webPreferences: {
      // 指定预加载脚本路径，用于向渲染进程安全暴露 IPC 能力
      preload: join(__dirname, '../preload/index.js'),
      // 开启上下文隔离：渲染进程与预加载脚本运行在隔离的 JS 上下文中，防止原型污染
      contextIsolation: true,
      // 关闭渲染进程对 Node.js API 的直接访问，降低安全风险
      nodeIntegration: false,
      // 关闭沙箱，让预加载脚本可以使用 Node 能力（配合 contextIsolation 保证安全）
      sandbox: false
    }
  })

  // 页面首帧渲染完成后再显示窗口，避免用户看到空白窗口
  mainWindow.on('ready-to-show', () => mainWindow.show())

  // 系统级最小化（含按钮、任务栏）或双击标题栏最大化时同样自动取消置顶
  mainWindow.on('minimize', () => setAlwaysOnTop(mainWindow, false))
  mainWindow.on('maximize', () => {
    setAlwaysOnTop(mainWindow, false)
    mainWindow.webContents.send('window:maximized-changed', true)
  })
  mainWindow.on('unmaximize', () => mainWindow.webContents.send('window:maximized-changed', false))

  // 监听键盘输入，用于处理开发者工具快捷键
  mainWindow.webContents.on('before-input-event', (event, input) => {
    // 只处理按键按下事件，忽略抬起事件
    if (input.type !== 'keyDown') {
      return
    }
    // 判断是否按下了 F12
    const isF12 = input.key === 'F12'
    // 判断是否按下了 Ctrl + Shift + I（不区分字母大小写）
    const isToggleShortcut =
      input.control && input.shift && (input.key === 'I' || input.key === 'i')
    // 命中任一快捷键时切换开发者工具
    if (isF12 || isToggleShortcut) {
      // 打开 / 关闭开发者工具
      mainWindow.webContents.toggleDevTools()
      // 阻止快捷键的默认行为，避免被页面或其他逻辑处理
      event.preventDefault()
    }
  })

  // 拦截页面内发起的 window.open / 新窗口打开请求
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    // 改用系统默认浏览器打开链接，而不是在应用内新建窗口
    void shell.openExternal(url)
    // 拒绝在应用内创建新窗口
    return { action: 'deny' }
  })

  // 读取开发服务器地址：electron-vite dev 启动时会注入该环境变量，生产环境不存在
  const rendererUrl = process.env['ELECTRON_RENDERER_URL']
  // 开发环境：直接加载 Vite 开发服务器地址，享受热更新
  if (rendererUrl) {
    // 异步加载开发服务器页面，忽略返回的 Promise
    void mainWindow.loadURL(rendererUrl)
  } else {
    // 生产环境：加载打包后的本地 HTML 文件
    void mainWindow.loadFile(join(__dirname, '../renderer/index.html'))
  }
}

// 等待 Electron 完成初始化（app ready）后再创建窗口
app.whenReady().then(() => {
  // 设置 Windows 任务栏分组及应用标识，需与 electron-builder 配置保持一致
  app.setAppUserModelId('com.wechat.ui')
  // 先注册 IPC 处理器，保证窗口创建后立即可调用
  registerIpcHandlers()
  // 创建主窗口
  createWindow()

  // macOS 特性：点击 Dock 图标且没有窗口时，重新创建一个窗口
  app.on('activate', () => {
    // 判断当前是否没有任何存活窗口
    if (BrowserWindow.getAllWindows().length === 0) {
      // 没有窗口时重新创建
      createWindow()
    }
  })
})

// 监听"所有窗口已关闭"事件
app.on('window-all-closed', () => {
  // 非 macOS 关窗即退出
  if (process.platform !== 'darwin') {
    // 退出应用（macOS 上保留进程，符合系统习惯）
    app.quit()
  }
})
