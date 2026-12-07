import { contextBridge, ipcRenderer } from 'electron'

const api = {
  minimize: (): Promise<void> => ipcRenderer.invoke('window:minimize'),
  toggleMaximize: (): Promise<boolean> => ipcRenderer.invoke('window:toggle-maximize'),
  close: (): Promise<void> => ipcRenderer.invoke('window:close'),
  platform: process.platform
}

contextBridge.exposeInMainWorld('api', api)

export type WechatApi = typeof api
