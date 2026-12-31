# wechat-ui

仿微信 PC 客户端的桌面应用，基于 **Electron + React + TypeScript + Vite** 构建，目前实现了登录、注册、会话恢复、主题切换和主界面骨架。

## 功能现状

- **登录**：手机号 + 密码 / 手机号 + 短信验证码（60 秒重发倒计时）
- **注册**：昵称、手机号、密码、短信验证码校验，注册成功后自动登录
- **会话恢复**：启动时用本地 token 请求当前用户，401 自动清理会话
- **退出登录**：调用登出接口并清理本地状态
- **无边框窗口**：自绘标题栏，支持拖拽、最小化、最大化、关闭
- **主题**：跟随系统 / 浅色 / 深色三态切换，配置持久化
- **主界面骨架**：侧边导航、会话列表占位、当前用户信息与退出入口

> 聊天、通讯录、朋友圈、设置目前是占位 UI，尚未接入业务。

## 技术栈

| 分类     | 选型                                                                         | 说明                                       |
| -------- | ---------------------------------------------------------------------------- | ------------------------------------------ |
| 桌面框架 | Electron `^31`                                                               | 主进程 / preload / 渲染进程三进程模型      |
| UI 框架  | React `^18` + React Router `^6`                                              | 函数组件 + HashRouter                      |
| 语言     | TypeScript `^5.6`                                                            | `strict` 全开，主进程与渲染进程分开配置    |
| 构建     | electron-vite `^2` + Vite `^5`                                               | main / preload / renderer 三目标构建与 HMR |
| 样式     | Tailwind CSS `^3.4` + WeUI `^2.6`                                            | Tailwind 为主，WeUI 提供基础样式           |
| 状态管理 | Zustand `^4.5`                                                               | 认证、主题两个 store，`persist` 持久化     |
| 网络     | Axios `^1.21`                                                                | 统一 Result 解包、Bearer Token、401 处理   |
| 代码规范 | ESLint 9（eslint-config-ali）+ Stylelint（stylelint-config-ali）+ Prettier 3 | 阿里前端规约 + Prettier 格式化             |
| 打包     | electron-builder `^24`                                                       | Windows NSIS 安装包                        |

运行时要求：**Node.js >= 20.19.0**（stylelint 17 的硬性要求，eslint-config-ali 也依赖较新的 Node）。

## 快速开始

### Windows 一键脚本（推荐）

脚本内已固定使用 Node 20.19.0 并设置好 PATH：

| 脚本          | 作用                                          |
| ------------- | --------------------------------------------- |
| `install.bat` | 安装依赖（`npm install`）                     |
| `start.bat`   | 启动开发环境（`npm run dev`，带热更新）       |
| `build.bat`   | 生产构建（`npm run build`，先类型检查再打包） |
| `preview.bat` | 运行构建产物（`npm run preview`）             |
| `dist.bat`    | 构建并生成 Windows 安装包（`npm run dist`）   |
| `lint.bat`    | 运行 ESLint + Stylelint                       |
| `format.bat`  | 运行 Prettier 格式化                          |

> 脚本中写死了 `NODE_HOME=D:\applications\nodejs\20.19.0`。如果 Node 安装位置不同，请修改各 `.bat` 顶部的 `NODE_HOME`。

### 手动命令

确保当前终端使用 Node 20.19：

```bash
npm install        # 安装依赖
npm run dev        # 开发（HMR）
npm run typecheck  # 类型检查（渲染进程 + 主进程）
npm run lint       # ESLint
npm run lint:style # Stylelint
npm run format     # Prettier 全量格式化
npm run build      # 类型检查 + 生产构建，产物在 out/
npm run preview    # 运行 out/ 中的构建产物
npm run dist       # 生产构建 + electron-builder 打包，安装包在 release/
```

## 后端约定

默认后端地址为 `http://localhost:8080`，可用环境变量覆盖：

| 环境变量          | 使用方            | 说明                             |
| ----------------- | ----------------- | -------------------------------- |
| `WECHAT_API_BASE` | Vite 开发代理目标 | 开发时 `/api` 请求被代理到此地址 |
| `VITE_API_BASE`   | 渲染进程生产环境  | 生产环境 Axios 的 `baseURL`      |

接口响应统一为 `{ code, message, data }`，`code === '00000'` 表示成功；业务错误由 `client.ts` 转换为 `ApiError`。除登录/注册/短信外，请求自动携带 `Authorization: Bearer <token>`。

已封装的接口：

| 方法 | 路径                       | 用途                                   |
| ---- | -------------------------- | -------------------------------------- |
| POST | `/api/sms/code`            | 发送短信验证码（注册/登录场景）        |
| POST | `/api/sms/verify`          | 校验短信验证码（已封装，页面暂未使用） |
| POST | `/api/user/register`       | 注册并返回 token                       |
| POST | `/api/auth/login/password` | 密码登录                               |
| POST | `/api/auth/login/sms`      | 短信验证码登录                         |
| POST | `/api/auth/logout`         | 退出登录                               |
| GET  | `/api/user/me`             | 获取当前用户信息                       |

## 目录结构

```text
wechat-ui/
├─ .editorconfig                     # 编辑器统一格式：UTF-8、CRLF、2 空格、100 列
├─ .gitattributes                    # Git 行尾策略：文本文件统一 CRLF
├─ .gitignore                        # 忽略 node_modules / out / release / dist / .idea 等
├─ .npmrc                            # Electron、electron-builder 二进制使用国内镜像
├─ .prettierrc.json                  # Prettier 规则（无分号、单引号、2 空格、100 列、CRLF）
├─ .prettierignore                   # Prettier 忽略清单（产物、锁文件等）
├─ eslint.config.mjs                 # ESLint 9 flat config，基于 eslint-config-ali
├─ stylelint.config.mjs              # Stylelint 配置，基于 stylelint-config-ali
├─ electron.vite.config.ts           # 三进程构建配置、@renderer 别名、开发代理
├─ electron-builder.yml              # 打包配置：NSIS 安装包、输出到 release/
├─ tailwind.config.js                # Tailwind：dark class 策略、扫描范围、品牌色
├─ postcss.config.js                 # PostCSS：tailwindcss + autoprefixer
├─ tsconfig.json                     # 渲染进程 TypeScript 配置（strict / react-jsx / 路径别名）
├─ tsconfig.node.json                # 主进程、preload、构建配置文件的 TypeScript 配置
├─ package.json                      # 依赖、npm scripts、engines（>=20.19.0）
├─ package-lock.json                 # npm 依赖锁文件（自动生成，不参与格式化）
├─ install.bat                       # 安装依赖
├─ start.bat                         # 开发启动
├─ build.bat                         # 生产构建
├─ preview.bat                       # 预览构建产物
├─ dist.bat                          # 打 Windows 安装包
├─ lint.bat                          # ESLint + Stylelint
├─ format.bat                        # Prettier 格式化
├─ scripts/
│  ├─ generate-icon-types.mjs        # 扫描 assets/icons 生成 IconName 类型（dev 下自动监听刷新）
│  └─ prettier-plugin-classnames-join.mjs # 本地 Prettier 插件：长 className 分段格式化
├─ docs/
│  └─ tsconfig.md                    # tsconfig 各配置项详解
└─ src/
   ├─ main/
   │  ├─ index.ts                    # Electron 主进程入口：注册各 IPC、创建窗口、生命周期
   │  ├─ window.ts                   # 主窗口配置、窗口控制 IPC（最小化 / 最大化 / 置顶 / 关闭 / 宽度）
   │  ├─ tooltip.ts                  # Tooltip 独立子窗口：创建、定位、显示 / 隐藏与相关 IPC
   │  ├─ theme.ts                    # 主题 IPC：同步原生主题（DWM 亚克力明暗）
   │  └─ device.ts                   # 设备标识 IPC：UUID 生成并持久化到 userData
   ├─ preload/
   │  ├─ index.ts                    # 预加载入口：汇总各模块并通过 contextBridge 暴露 window.api
   │  ├─ window.ts                   # 窗口控制相关 API
   │  ├─ system.ts                   # 原生主题同步、设备标识、平台信息
   │  └─ tooltip.ts                  # Tooltip 显示 / 隐藏、内容下发、尺寸上报与相关类型
   └─ renderer/
      ├─ index.html                  # 主窗口 HTML：CSP、#root 挂载点
      ├─ tooltip.html                # Tooltip 子窗口 HTML：CSP、#root 挂载点
      └─ src/
         ├─ main.tsx                 # React 入口：样式、主题初始化、挂载 App
         ├─ tooltip.tsx              # Tooltip 子窗口入口：挂载 TooltipOverlay
         ├─ App.tsx                  # 根组件：会话恢复、主题监听、路由与标题栏
         ├─ router.tsx               # 路由表与登录守卫（RequireAuth / GuestOnly）
         ├─ vite-env.d.ts            # Vite 客户端类型引用
         ├─ api/
         │  ├─ client.ts             # Axios 实例、Token 注入、Result 解包、401 处理
         │  ├─ types.ts              # 接口请求/响应 DTO 类型
         │  └─ auth.ts               # 短信、注册、登录、登出、当前用户接口
         ├─ components/
         │  ├─ TitleBar.tsx          # 自绘标题栏：拖拽区、主题切换、窗口按钮
         │  ├─ ThemeToggle.tsx       # 主题三态切换按钮
         │  ├─ Tooltip.tsx           # 全局 Tooltip 控制器：监听 data-tooltip 悬停并通知主进程显示
         │  ├─ TooltipOverlay.tsx    # Tooltip 子窗口内容渲染与尺寸上报
         │  ├─ AuthLayout.tsx        # 登录/注册页左右分栏布局与品牌区
         │  └─ FormField.tsx         # 通用输入框（标签、右侧插槽、统一交互样式）
         ├─ hooks/
         │  └─ useChatScroll.ts      # 聊天滚动：按会话恢复位置、贴底跟随、跳转按钮显隐
         ├─ lib/
         │  ├─ device.ts             # 生成并持久化设备 ID
         │  ├─ theme.ts              # 主题解析与应用（dark class / data 属性 / colorScheme）
         │  └─ validators.ts         # 手机号、验证码、密码、昵称校验
         ├─ pages/
         │  ├─ Login.tsx             # 登录页：密码/短信两种方式 + 验证码倒计时
         │  ├─ Register.tsx          # 注册页：表单校验 + 用户协议勾选
         │  └─ Home.tsx              # 首页骨架：侧边导航、会话占位、退出登录
         ├─ stores/
         │  ├─ auth.ts               # 认证状态：token 持久化、登录/注册/登出/恢复
         │  └─ theme.ts              # 主题状态：mode 持久化与切换
         └─ styles/
            ├─ index.css             # 引入 theme 变量 + Tailwind 指令 + 全局基础样式
            └─ theme/                # 按用途拆分的微信风格日夜配色变量（每个文件含 :root / .dark 两套）
               ├─ background.css     # 背景与面板
               ├─ text.css           # 文字与图标
               ├─ border.css         # 边框与分隔线
               ├─ brand.css          # 品牌与状态色
               ├─ active.css         # 激活 / 选中
               ├─ interaction.css    # hover 等交互状态底色
               ├─ chat.css           # 聊天气泡
               ├─ scrollbar.css      # 滚动条滑块
               └─ tooltip.css        # Tooltip 浮层
```

`node_modules/`（依赖）、`out/`（构建产物）、`release/`（安装包）为生成目录，不在仓库中。

## 架构说明

### 三进程模型

- **主进程**（`src/main/`）：入口 `index.ts` 负责注册各模块 IPC 与生命周期；`window.ts` 创建按屏幕工作区比例计算初始尺寸的无边框主窗口并处理窗口控制，`tooltip.ts` 维护独立的透明 Tooltip 子窗口，`theme.ts`、`device.ts` 分别提供原生主题同步与设备标识。开发构建通过 `ELECTRON_RENDERER_URL` 加载，生产构建通过 `loadFile` 加载 `out/renderer/index.html`。
- **预加载**（`src/preload/`）：在 `contextIsolation: true`、`nodeIntegration: false` 下，由 `index.ts` 汇总 `window.ts`、`system.ts`、`tooltip.ts` 的 API，通过 `contextBridge` 暴露为 `window.api`。
- **渲染进程**（`src/renderer`）：React 应用，只通过 `window.api` 或 Axios 访问外部能力，不直接使用 Node API。

### 请求链路

- **开发环境**：Axios `baseURL` 为空，请求 `/api/*` 由 Vite 开发服务器代理到 `WECHAT_API_BASE`，同源请求，无 CORS 问题，并能在 DevTools 中查看。
- **生产环境**：页面以 `file://` 加载，Axios 直连 `VITE_API_BASE`。`file://` 源不受常规 CORS 限制，因此后端无需配置 CORS；如果以后改为 HTTP 托管渲染页面，则需要后端开启 CORS。

### 鉴权与状态

- `stores/auth.ts` 持久化 `token`（localStorage key：`wechat.auth`）。启动时 `restore()` 调用 `/api/user/me` 校验 token；401 时清空会话。
- Axios 请求拦截器通过 `setTokenProvider` 注入 `Authorization`；响应拦截器遇到 401 调用 `setUnauthorizedHandler` 清理会话。
- 设备标识由 `lib/device.ts` 生成并保存在 localStorage（`wechat.deviceId`），登录/注册请求都会携带 `deviceId`、`deviceType`、`deviceName`。

### 主题

- 支持 `system` / `light` / `dark` 三种模式，持久化 key 为 `wechat.theme`。
- `applyTheme` 在 `<html>` 上切换 `.dark` 类、设置 `data-weui-theme` 与 `color-scheme`；Tailwind 使用 `darkMode: 'class'`。
- 所有颜色通过 `styles/theme/` 下按用途拆分的 `--wx-*` CSS 变量定义，每个文件内日夜模式各一套；新增弹窗、下拉菜单等组件配色时新建对应文件并在 `styles/index.css` 顶部引入。

### 窗口与安全

- 无边框窗口 + 自绘标题栏，通过 `WebkitAppRegion` 区分拖拽区与可点击区。
- 开发快捷方式：F12 或 Ctrl+Shift+I 打开开发者工具。
- 外部链接通过 `setWindowOpenHandler` 交给系统浏览器打开。
- `index.html` 设置了内容安全策略（CSP）。

## 代码规范

- **EditorConfig / Prettier**：2 空格缩进、单引号、无分号、行宽 100、CRLF 行尾。
- **长 className 格式化**：className 超过 60 字符时，自动拆成多个字符串并用 `[...].join(' ')` 组合，每段一行；不超过 60 字符保持单行。该规则由本地插件 `scripts/prettier-plugin-classnames-join.mjs` 实现，IDE 保存与 `format.bat` 都会生效。
- **ESLint**：基于 `eslint-config-ali`，启用 TypeScript 类型感知检查（`tsconfig.json` + `tsconfig.node.json`），并用 `eslint-config-prettier` 关闭与格式化冲突的规则。
- **Stylelint**：基于 `stylelint-config-ali`，放行 Tailwind 的 `@tailwind`、`@apply` 等指令。

## 打包常见问题（Windows）

### winCodeSign 解压失败：Cannot create symbolic link

首次 `dist.bat` 时，electron-builder 会下载 `winCodeSign` 工具包到 `%LOCALAPPDATA%\electron-builder\Cache\winCodeSign\`。该压缩包内含 macOS 的 `.dylib` 符号链接，而 Windows 普通用户默认没有创建符号链接的权限，7-Zip 解压会报：

```text
ERROR: Cannot create symbolic link ... 客户端没有所需的特权
```

任选一种方式解决：

1. 开启 Windows **开发者模式**（设置 → 系统 → 开发者选项），然后重新打包；
2. 或第一次打包时右键 **以管理员身份运行** `dist.bat`。解压成功后缓存会保留，之后普通权限即可；
3. 或预先手动解压缓存（无需管理员）：把下载的 `winCodeSign-2.6.0.7z` 解压到 `%LOCALAPPDATA%\electron-builder\Cache\winCodeSign\winCodeSign-2.6.0\`，排除 `darwin` 和 `linux` 目录（Windows 构建用不到）。

### NSIS 资源下载超时（GitHub）

`.npmrc` 已配置 npmmirror 镜像，但镜像只在通过 `npm run dist` / `dist.bat` 运行时生效；直接执行 `electron-builder` 会从 GitHub 下载，容易超时。请始终使用脚本打包。

打包产物位于 `release/WeChatUI Setup <version>.exe`；未配置图标时会使用 Electron 默认图标。

## 已知限制与后续计划

- 聊天、通讯录、朋友圈、设置仅为主界面占位，尚未接入真实业务。
- `verifySmsCode` 接口已封装，但页面暂未直接调用（验证码校验由后端在注册/登录时完成）。
- 打包目标目前只有 Windows NSIS 安装包。
- 首页会展示当前用户 ID；后续接入会话与消息能力。
