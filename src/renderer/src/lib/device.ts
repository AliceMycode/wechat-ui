/**
 * 获取设备唯一标识。
 * 由主进程生成并持久化到 userData 目录，清理渲染进程 storage 或切换 origin 都不影响。
 */
export function getDeviceId(): Promise<string> {
  return window.api.getDeviceId()
}
