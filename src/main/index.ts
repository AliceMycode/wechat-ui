import { app, BrowserWindow, ipcMain, net, shell } from 'electron'
import { join } from 'path'

const API_BASE = process.env['WECHAT_API_BASE'] ?? 'http://localhost:8080'

interface HttpRequestPayload {
  path: string
  method?: string
  headers?: Record<string, string>
  body?: unknown
}

interface HttpResponsePayload {
  status: number
  body: unknown
}

function registerIpcHandlers(): void {
  ipcMain.handle(
    'http:request',
    async (_event, payload: HttpRequestPayload): Promise<HttpResponsePayload> => {
      const controller = new AbortController()
      const timer = setTimeout(() => controller.abort(), 15000)
      try {
        const init: RequestInit = {
          method: payload.method ?? 'GET',
          headers: { 'Content-Type': 'application/json', ...payload.headers },
          signal: controller.signal
        }
        if (payload.body !== undefined) {
          init.body = JSON.stringify(payload.body)
        }
        const response = await net.fetch(`${API_BASE}${payload.path}`, init)
        console.log(`[api] ${init.method} ${payload.path} -> ${response.status}`)
        const text = await response.text()
        let body: unknown = null
        if (text) {
          try {
            body = JSON.parse(text)
          } catch {
            body = text
          }
        }
        return { status: response.status, body }
      } finally {
        clearTimeout(timer)
      }
    }
  )

  ipcMain.handle('window:minimize', (event) => {
    BrowserWindow.fromWebContents(event.sender)?.minimize()
  })

  ipcMain.handle('window:toggle-maximize', (event): boolean => {
    const target = BrowserWindow.fromWebContents(event.sender)
    if (!target) {
      return false
    }
    if (target.isMaximized()) {
      target.unmaximize()
      return false
    }
    target.maximize()
    return true
  })

  ipcMain.handle('window:close', (event) => {
    BrowserWindow.fromWebContents(event.sender)?.close()
  })
}

function createWindow(): void {
  const mainWindow = new BrowserWindow({
    width: 1000,
    height: 680,
    minWidth: 880,
    minHeight: 560,
    frame: false,
    show: false,
    backgroundColor: '#f5f5f5',
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false
    }
  })

  mainWindow.on('ready-to-show', () => mainWindow.show())

  mainWindow.webContents.on('before-input-event', (event, input) => {
    if (input.type !== 'keyDown') {
      return
    }
    const isF12 = input.key === 'F12'
    const isToggleShortcut =
      input.control && input.shift && (input.key === 'I' || input.key === 'i')
    if (isF12 || isToggleShortcut) {
      mainWindow.webContents.toggleDevTools()
      event.preventDefault()
    }
  })

  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    void shell.openExternal(url)
    return { action: 'deny' }
  })

  const rendererUrl = process.env['ELECTRON_RENDERER_URL']
  if (rendererUrl) {
    void mainWindow.loadURL(rendererUrl)
  } else {
    void mainWindow.loadFile(join(__dirname, '../renderer/index.html'))
  }
}

app.whenReady().then(() => {
  app.setAppUserModelId('com.wechat.ui')
  registerIpcHandlers()
  createWindow()

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow()
    }
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
  }
})
