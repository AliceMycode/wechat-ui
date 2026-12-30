import { resolve } from 'path'
import { defineConfig, externalizeDepsPlugin, loadEnv } from 'electron-vite'
import react from '@vitejs/plugin-react'
import { normalizePath, type Plugin } from 'vite'

import svgr from 'vite-plugin-svgr'
import { generateIconTypes } from './scripts/generate-icon-types.mjs'

// 图标目录（与 scripts/generate-icon-types.mjs 中的路径保持一致）
const ICONS_DIR = normalizePath(resolve('src/renderer/src/assets/icons'))

// 启动/构建时生成 IconName 类型；开发期监听图标目录，新增或删除 svg 时实时重新生成
function iconTypesPlugin(): Plugin {
  return {
    name: 'icon-types-plugin',
    buildStart() {
      generateIconTypes()
    },
    configureServer(server) {
      const regenerate = (file: string): void => {
        const path = normalizePath(file)
        if (path.startsWith(ICONS_DIR) && path.endsWith('.svg')) {
          generateIconTypes()
        }
      }
      server.watcher.add(ICONS_DIR)
      server.watcher.on('add', regenerate)
      server.watcher.on('unlink', regenerate)
    }
  }
}

// electron-vite 把工程拆成三个构建目标分别打包：
//   main     → 主进程（Node 环境，src/main）
//   preload  → 预加载脚本（隔离环境，src/preload，可通过 contextBridge 暴露 API）
//   renderer → 渲染进程（浏览器环境，React 应用，src/renderer）
//
// 使用函数式配置，拿到当前 mode（dev 为 development，build 为 production），
// 以便按环境读取对应的 .env 文件。
export default defineConfig(({ mode }) => {
  // 手动加载 .env / .env.[mode] 文件；第三个参数传 '' 表示加载所有变量，
  // 因为默认只加载 VITE_ 前缀，而 WECHAT_API_BASE 没有前缀（它只给配置文件用，不暴露给渲染进程）
  const env = loadEnv(mode, process.cwd(), '')

  // 后端地址：优先读 .env.[mode] 或系统环境变量，都没有时回退到本地默认值
  const API_BASE = env.WECHAT_API_BASE || 'http://localhost:8080'

  return {
    // 主进程构建配置
    main: {
      // 把 npm 依赖从产物中排除，运行时直接从 node_modules 加载（体积小、构建快）
      plugins: [externalizeDepsPlugin()]
    },
    // 预加载脚本构建配置
    preload: {
      plugins: [externalizeDepsPlugin()]
    },
    // 渲染进程（React）构建配置
    renderer: {
      resolve: {
        alias: {
          // '@renderer' 指向渲染进程源码根目录，与 tsconfig.json 的 paths 保持一致
          '@renderer': resolve('src/renderer/src')
        }
      },
      server: {
        // 仅开发环境生效：页面发出的 /api 请求由 Vite 代理转发给后端。
        // 浏览器视角是"同源"请求，所以没有 CORS 问题，且请求能在 DevTools Network 里看到
        proxy: {
          '/api': {
            target: API_BASE,
            changeOrigin: true
          }
        }
      },
      // 启用 React 插件（@vitejs/plugin-react），提供 JSX 转换、Fast Refresh（热更新）等
      // svgr 让 `*.svg?react` 在构建期转成 React 组件，图标源文件保持为标准 .svg
      plugins: [react(), svgr(), iconTypesPlugin()]
      // build: { target: 'chrome126' },   // 生产构建（Rollup+esbuild）
      // esbuild: { target: 'esnext' }     // 开发期即时转译
    }
  }
})
