import { contextBridge } from 'electron'
import { systemApi } from './system'
import { tooltipApi } from './tooltip'
import { windowApi } from './window'

// 汇总各类 IPC 能力，通过 window.api 暴露给渲染进程
const api = {
  ...windowApi,
  ...systemApi,
  ...tooltipApi
}

contextBridge.exposeInMainWorld('api', api)

export type WechatApi = typeof api

// 渲染进程通过 window.api 访问上述 API；声明与 api 对象共用同一类型，IDE 可直接关联到各方法
declare global {
  interface Window {
    api: WechatApi
  }
}
