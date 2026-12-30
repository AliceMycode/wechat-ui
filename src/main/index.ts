import { app, BrowserWindow } from 'electron'
import { registerDeviceIpc } from './device'
import { registerThemeIpc } from './theme'
import { createTooltipWindow, registerTooltipIpc } from './tooltip'
import { createMainWindow, registerWindowIpc } from './window'

// 创建主窗口与 Tooltip 子窗口
function openWindows(): void {
  createMainWindow()
  // 提前创建并加载隐藏的 Tooltip 子窗口，避免首次悬停时等待页面加载
  createTooltipWindow()
}

// 等待 Electron 完成初始化（app ready）后再创建窗口
app.whenReady().then(() => {
  // 设置 Windows 任务栏分组及应用标识，需与 electron-builder 配置保持一致
  app.setAppUserModelId('com.wechat.ui')
  // 先注册 IPC 处理器，保证窗口创建后立即可调用
  registerWindowIpc()
  registerThemeIpc()
  registerDeviceIpc()
  registerTooltipIpc()
  // 创建主窗口与 Tooltip 子窗口
  openWindows()

  // macOS 特性：点击 Dock 图标且没有窗口时，重新创建一个窗口
  app.on('activate', () => {
    // 判断当前是否没有任何存活窗口
    if (BrowserWindow.getAllWindows().length === 0) {
      openWindows()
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
