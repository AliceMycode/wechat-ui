import { ipcMain, nativeTheme } from 'electron'

// 注册原生主题同步 IPC：切换 DWM 亚克力明暗并返回实际解析结果
export function registerThemeIpc(): void {
  // 处理器：同步窗口的 DWM 亚克力明暗，返回实际解析结果（true = 深色）
  // 浅色模式下必须把原生主题切成 light，Acrylic 才会以浅色绘制并透出背景
  ipcMain.handle('theme:set-source', (_event, mode: 'system' | 'light' | 'dark'): boolean => {
    nativeTheme.themeSource = mode
    return nativeTheme.shouldUseDarkColors
  })
}
