/** 文件大小展示，例如 1024 → 1.0 KB */
export function formatFileSize(bytes: number): string {
  // 小于 1KB走这
  if (bytes < 1024) return `${bytes} B`
  // 大于 1KB 小于1MB 走这
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`
}

/** 取小写扩展名，没有扩展名时返回空串 */
export function fileExtension(name: string): string {
  const index = name.lastIndexOf('.')
  return index >= 0 ? name.slice(index + 1).toLowerCase() : ''
}
