import type { ComponentType, JSX, SVGProps } from 'react'
import type { IconName } from './icon-names'

export type { IconName }

type SvgComponent = ComponentType<SVGProps<SVGSVGElement>>

// 构建期自动收集 assets/icons 下所有 SVG（?react 由 SVGR 转成 React 组件），
// key 形如 ../assets/icons/chat-active.svg，统一截取文件名作为图标名
const ICONS = Object.fromEntries(
  Object.entries(
    import.meta.glob<SvgComponent>('../assets/icons/*.svg', {
      eager: true, // 立即静态导入，直接返回对象，而不是返回 () => Promise 懒加载函数
      query: '?react', // 给每个 svg 路径追加 ?react，交给 vite-plugin-svgr 转成 React 组件
      import: 'default' // 取模块的默认导出，也就是组件本身
    })
  ).map(([path, Svg]) => [path.slice(path.lastIndexOf('/') + 1, -'.svg'.length), Svg])
) as Record<string, SvgComponent>

interface IconProps {
  name: IconName
  size?: number
  className?: string
}

/** 统一 SVG 图标入口：按名称渲染 assets/icons 下的 SVG（构建期由 SVGR 转成组件） */
export default function Icon({ name, size = 24, className }: IconProps): JSX.Element {
  const Svg = ICONS[name]
  return <Svg width={size} height={size} className={className} aria-hidden="true" />
}
