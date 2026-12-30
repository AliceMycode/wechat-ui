import { ipcRenderer, type IpcRendererEvent } from 'electron'

/** 主窗口控制相关 API（最小化、最大化、置顶、关闭、宽度调整与状态监听） */
export const windowApi = {
  minimize: (): Promise<void> => ipcRenderer.invoke('window:minimize'),
  toggleMaximize: (): Promise<boolean> => ipcRenderer.invoke('window:toggle-maximize'),
  // 切换窗口置顶（最新状态由 onAlwaysOnTopChanged 通知）
  toggleAlwaysOnTop: (): Promise<void> => ipcRenderer.invoke('window:toggle-always-on-top'),
  // 监听主进程通知的置顶状态变化（如最小化/最大化后自动取消置顶），返回取消监听函数
  onAlwaysOnTopChanged: (callback: (alwaysOnTop: boolean) => void): (() => void) => {
    const listener = (_event: IpcRendererEvent, alwaysOnTop: boolean): void => {
      callback(alwaysOnTop)
    }
    ipcRenderer.on('window:always-on-top-changed', listener)
    return () => ipcRenderer.removeListener('window:always-on-top-changed', listener)
  },
  // 监听主进程通知的最大化状态变化（含双击标题栏最大化/还原），返回取消监听函数
  onMaximizedChanged: (callback: (maximized: boolean) => void): (() => void) => {
    const listener = (_event: IpcRendererEvent, maximized: boolean): void => {
      callback(maximized)
    }
    ipcRenderer.on('window:maximized-changed', listener)
    return () => ipcRenderer.removeListener('window:maximized-changed', listener)
  },
  close: (): Promise<void> => ipcRenderer.invoke('window:close'),
  // 调整窗口宽度（拖拽会话列表超出上下限时推拉主窗口）
  setWindowWidth: (width: number): Promise<void> => ipcRenderer.invoke('window:set-width', width)
}
