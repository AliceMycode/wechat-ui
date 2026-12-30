// 扫描 assets/icons 下的 svg 文件名，生成 IconName 联合类型声明（供 Icon 组件及调用方校验图标名）
import { readdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'

const iconsDir = join(process.cwd(), 'src/renderer/src/assets/icons')
const outFile = join(process.cwd(), 'src/renderer/src/components/icon-names.d.ts')

// 重新扫描图标目录并覆盖生成类型声明（也供 electron.vite.config.ts 监听目录变化时调用）
export function generateIconTypes() {
  const names = readdirSync(iconsDir)
    .filter((file) => file.endsWith('.svg'))
    .map((file) => file.slice(0, -'.svg'.length))
    .sort()

  const lines = [
    '// 此文件由 scripts/generate-icon-types.mjs 自动生成，请勿手动修改',
    'export type IconName =',
    '',
    ...names.map((name) => `    | '${name}'`)
  ]

  writeFileSync(outFile, `${lines.join('\r\n')}\r\n`, 'utf-8')
}

// 作为脚本直接运行（npm run icons）时生成一次；被构建配置 import 时不自动执行
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  generateIconTypes()
}
