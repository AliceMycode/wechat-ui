import { contextBridge, ipcRenderer } from 'electron'

const api = {
  minimize: (): Promise<void> => ipcRenderer.invoke('window:minimize'),
  toggleMaximize: (): Promise<boolean> => ipcRenderer.invoke('window:toggle-maximize'),
  close: (): Promise<void> => ipcRenderer.invoke('window:close'),
  // 调整窗口宽度（拖拽会话列表超出上下限时推拉主窗口）
  setWindowWidth: (width: number): Promise<void> => ipcRenderer.invoke('window:set-width', width),
  setNativeTheme: (mode: 'system' | 'light' | 'dark'): Promise<boolean> =>
    ipcRenderer.invoke('theme:set-source', mode),
  getDeviceId: (): Promise<string> => ipcRenderer.invoke('device:get-id'),
  platform: process.platform
}

contextBridge.exposeInMainWorld('api', api)

export type WechatApi = typeof api

// 渲染进程通过 window.api 访问上述 API；声明与 api 对象共用同一类型，IDE 可直接关联到各方法
declare global {
  interface Window {
    api: WechatApi
  }
}
