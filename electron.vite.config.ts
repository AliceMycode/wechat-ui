import { resolve } from 'path'
import { defineConfig, externalizeDepsPlugin } from 'electron-vite'
import react from '@vitejs/plugin-react'

// 后端地址：可通过环境变量 WECHAT_API_BASE 覆盖（例如指向测试/预发环境）
const API_BASE = process.env.WECHAT_API_BASE ?? 'http://localhost:8080'

// electron-vite 把工程拆成三个构建目标分别打包：
//   main     → 主进程（Node 环境，src/main）
//   preload  → 预加载脚本（隔离环境，src/preload，可通过 contextBridge 暴露 API）
//   renderer → 渲染进程（浏览器环境，React 应用，src/renderer）
export default defineConfig({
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
    plugins: [react()],
    // build: { target: 'chrome126' },   // 生产构建（Rollup+esbuild）
    // esbuild: { target: 'esnext' }     // 开发期即时转译
  },
})
