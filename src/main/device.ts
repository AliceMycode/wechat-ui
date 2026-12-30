import { app, ipcMain } from 'electron'
import { randomUUID } from 'node:crypto'
import { readFile, writeFile } from 'node:fs/promises'
import { join } from 'path'

// 注册设备标识 IPC：首次启动生成 UUID 并持久化在主进程 userData 目录
export function registerDeviceIpc(): void {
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
