import { ipcRenderer } from 'electron'

/** 系统能力 API：原生主题同步（DWM 亚克力明暗）与设备标识 */
export const systemApi = {
  setNativeTheme: (mode: 'system' | 'light' | 'dark'): Promise<boolean> =>
    ipcRenderer.invoke('theme:set-source', mode),
  getDeviceId: (): Promise<string> => ipcRenderer.invoke('device:get-id'),
  platform: process.platform
}
