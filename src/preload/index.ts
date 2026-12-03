import { contextBridge, ipcRenderer } from 'electron'

export interface HttpRequestOptions {
  path: string
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE'
  headers?: Record<string, string>
  body?: unknown
}

export interface HttpResponsePayload {
  status: number
  body: unknown
}

const api = {
  request: (options: HttpRequestOptions): Promise<HttpResponsePayload> =>
    ipcRenderer.invoke('http:request', options),
  minimize: (): Promise<void> => ipcRenderer.invoke('window:minimize'),
  toggleMaximize: (): Promise<boolean> => ipcRenderer.invoke('window:toggle-maximize'),
  close: (): Promise<void> => ipcRenderer.invoke('window:close'),
  platform: process.platform
}

contextBridge.exposeInMainWorld('api', api)

export type WechatApi = typeof api
