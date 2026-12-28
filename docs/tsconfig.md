# tsconfig.json 配置详解（wechat-ui）

> 适用项目：Electron + React + TypeScript + Vite（electron-vite）
> 配套文件：`tsconfig.node.json`（主进程/preload）、`tsconfig.web.json`（渲染进程，继承本文件）

## 顶层结构

```jsonc
{
  "compilerOptions": { ... },   // 编译器行为配置
  "include": [ ... ]            // 参与编译/类型检查的文件范围
}
```

---

## 一、compilerOptions 逐项解释

### 1. `"target": "ES2020"`

编译目标语法级别，决定 TS 把代码"降级"到哪个 JS 版本。

- 设为 ES2020：可选链 `?.`、空值合并 `??`、`Promise.allSettled` 等 ES2020 语法原样保留，不额外降级
- 如果设成 ES5，这些语法会被改写成三元表达式、辅助函数等，产物变大变慢
- Electron 内置的 Chromium/Node 很新，ES2020 完全够用，产物接近源码

> **注意（本项目实测结论）**：本项目的 `tsc` 只做类型检查（`noEmit: true`）， **不负责产出 JS**，因此 `target`
> 不会决定最终产物的语法级别。真正转译代码的是 esbuild：electron-vite 会根据 Electron 版本自动设置构建 target（Electron 31 →
> 渲染进程 `chrome126`，主进程/preload `node20`），且 esbuild **不读取** tsconfig 的 `target`。
> tsconfig 的 `target` 在这里的实际作用是 **类型检查层面的语义**：默认 `lib` 的推导、`useDefineForClassFields`
> 的默认值、部分语法门限判断。

### 2. `"useDefineForClassFields": true`

控制 class 字段的编译方式，影响 class 里字段的语义。

```ts
class Foo {
  bar = 1
}
```

- `true`：按 ES2022 标准语义编译，用 `Object.defineProperty` 定义字段（真正的"类字段"行为）
- `false`：用赋值语义（`this.bar = 1`），更接近旧式写法

`true` 是更标准、更符合现代 JS 的行为。和 `target` 配合：`target` 是 ES2022+ 时它默认就是 `true`。这里显式开启，保证 class
字段行为符合现代标准，避免继承场景下的微妙差异。

> 补充：esbuild 转译时会读取 tsconfig 的 `useDefineForClassFields`，所以这里显式写 `true`，能保证类型检查与运行时语义一致。

### 3. `"lib": ["ES2020", "DOM", "DOM.Iterable"]`

声明 TS 认为"有哪些内置 API/类型可用"，影响类型检查和 IDE 补全。

- `"ES2020"`：ES2020 标准库类型（`Promise.allSettled`、`String.prototype.matchAll`、`BigInt` 等）
- `"DOM"`：浏览器 DOM API 类型（`document`、`window`、`HTMLElement`、`fetch` 等）
- `"DOM.Iterable"`：让 DOM 集合类型可迭代（`NodeList`、`HTMLCollection` 能用于 `for...of`、展开运算符）

注意：这个 `lib` 是给渲染进程用的（有 DOM）。主进程没有 DOM，所以主进程用单独的 `tsconfig.node.json`。

`lib` 通常和 `target` 版本对齐（ES2020 ↔ ES2020），避免"语法是 ES2020 但类型库缺对应 API"的别扭。

### 4. `"module": "ESNext"`

输出（或类型检查层面认知的）模块格式。

- `ESNext`：用最新的 ES Module 语法（`import`/`export` 原样保留）
- 对比 `CommonJS`：会转成 `require`/`module.exports`

因为最终由 Vite/esbuild 打包，这里设 `ESNext` 表示"按 ESM 语义理解代码"，配合 `moduleResolution: "Bundler"` 使用。

> 注意：`import.meta`（如 `import.meta.env.DEV`）只有在 `module` 为 `es2020`/`es2022`/`esnext`/`system` 时才被 TS
> 允许，所以这个配置不能随便删。

### 5. `"skipLibCheck": true`

跳过对 `node_modules` 里 `.d.ts` 声明文件的类型检查。

- `true`：不检查第三方库的类型声明文件，大幅加快类型检查速度
- 代价：第三方库声明文件里如果有类型错误，不会报出来

实际项目几乎都开 `true`，因为第三方库的声明文件质量参差不齐，检查它们纯属浪费时间，还可能报一堆你改不了的错。

### 6. `"moduleResolution": "Bundler"`

模块解析策略，决定 TS 怎么根据 `import` 语句去找对应文件。

- `Bundler`：模拟打包器（Vite/webpack）的解析规则
- 支持省略扩展名：`import './foo'` 能解析到 `foo.ts`/`foo.tsx`
- 支持 `package.json` 的 `exports` 字段
- 对比 `Node`：要求写全扩展名或用 Node 的解析规则，和 Vite 写法不匹配

这是专门为 Vite 这类打包器设计的解析模式，必须配 `module: "ESNext"` 使用。

> 注意：路径别名（如 `@renderer/*`） **不是**这个选项解析的，而是由下面的 `baseUrl` + `paths` 负责。

### 7. `"resolveJsonModule": true`

允许直接 import JSON 文件。

```ts
import config from './config.json'
```

- `true`：可以 import JSON，TS 会推导出它的类型
- `false`：import JSON 会报错

常用于导入配置文件、语言包等。

### 8. `"isolatedModules": true`

要求每个文件必须能独立编译，不能依赖"跨文件的类型信息"做转译。

原因：Vite/esbuild 是逐文件转译的（不做全局类型分析），某些 TS 特性（如 `const enum`、仅类型的 export）在逐文件转译时会出问题。开启后
TS 会提前报错提醒你：

```ts
// ❌ 会报错：必须用 `export type`
export {SomeType} from './types'

// ✅ 正确写法
export type {SomeType} from './types'
```

这是 Vite/esbuild 逐文件转译的前提，不开的话可能编译通过但运行时报错。

### 9. `"noEmit": true`

只做类型检查，不输出任何文件。

- `true`：tsc 只检查类型，不生成 `.js` 文件
- 产物由 Vite/esbuild 生成，tsc 不负责产出

这是现代前端项目的标准做法：tsc 管类型，bundler 管产物，职责分离。

### 10. `"jsx": "react-jsx"`

JSX 的编译方式。

- `react-jsx`：React 17+ 的自动运行时，写 JSX 不需要手动 `import React`
- 对比 `react`：旧方式，每个用 JSX 的文件都要 `import React from 'react'`

```tsx
// 用 react-jsx 后，这样写就行，不用 import React
export function App() {
  return <div>Hello</div>
}
```

编译后会自动引入 `react/jsx-runtime`，更简洁。注意：不配置 `jsx` 时，`.tsx` 文件会直接报错（"Cannot use JSX unless the
'--jsx' flag is provided"）。

### 11. `"strict": true`

开启全套严格类型检查，是一个总开关，等价于同时开启：

| 子选项                         | 作用                                   |
|--------------------------------|----------------------------------------|
| `strictNullChecks`             | `null`/`undefined` 必须显式处理        |
| `strictFunctionTypes`          | 函数参数类型检查更严格（逆变）         |
| `strictBindCallApply`          | `bind`/`call`/`apply` 参数类型严格校验 |
| `strictPropertyInitialization` | class 属性必须初始化                   |
| `noImplicitAny`                | 不允许隐式 `any`                       |
| `noImplicitThis`               | 不允许隐式 `this`                      |
| `alwaysStrict`                 | 输出 `"use strict"`                    |

开启后类型更安全，但写代码要求更高。新项目强烈建议开。

### 12. `"noUnusedLocals": true`

声明了但未使用的局部变量报错。

```ts
const unused = 123 // ❌ 报错：'unused' is declared but never read
```

防止产生死代码，保持代码整洁。

### 13. `"noUnusedParameters": true`

声明了但未使用的函数参数报错。

```ts
function foo(a: number, b: string) {
  // ❌ b 未使用，报错
  return a
}
```

如果某个参数确实用不到，可以用下划线开头绕过：`_b: string`。

和 `noUnusedLocals` 配合，逼你清理无用代码。

### 14. `"forceConsistentCasingInFileNames": true`

强制文件名大小写一致。

防止在 macOS/Windows（大小写不敏感）能跑、在 Linux（大小写敏感）报错：

```ts
import Foo from './foo' // 实际文件是 Foo.tsx → 报错提醒
```

跨平台协作时很有用，避免"我本地能跑，CI 上挂"的问题。

### 15. `"baseUrl": "."`

路径别名的基准目录，设为项目根目录。

配合下面的 `paths` 使用，`paths` 里的相对路径都相对于 `baseUrl` 解析。

### 16. `"paths": { "@renderer/*": ["src/renderer/src/*"] }`

路径别名映射。

```ts
// 不用写一长串相对路径
import Foo from '@renderer/components/Foo'

// 等价于
import Foo from '../../components/Foo'
```

关键：这个别名必须和 `electron.vite.config.ts` 里的 `resolve.alias` 完全一致：

```ts
// electron.vite.config.ts
resolve: {
  alias: {
    '@renderer'
  :
    resolve('src/renderer/src')
  }
}
```

- tsconfig 的 `paths`：给 TS 类型检查 + IDE 用
- Vite 的 `alias`：给实际构建用

两边不一致的后果：IDE 不报错（tsconfig 认），但构建报错（Vite 不认），或反过来。这是非常常见的坑。

---

## 二、include 解释

```jsonc
"include": ["src/renderer/src", "src/preload/index.ts"]
```

参与类型检查的文件范围。

| 路径                    | 作用                                          |
|-------------------------|-----------------------------------------------|
| `src/renderer/src`      | 渲染进程（React）源码                         |
| `src/preload/index.ts`  | preload 暴露的 `window.api` 类型声明（`declare global`） |

第二个很关键：preload 通过 `contextBridge` 往 `window` 上挂 API，渲染进程要用 `window.api.xxx`。这个文件的
`declare global` 声明了 `window.api` 的类型（直接取自 `api` 对象的 `typeof`），渲染进程才能有类型提示和检查。

主进程代码不在 `include` 里，因为它由 `tsconfig.node.json` 单独检查（没有 DOM，环境不同）。

---

## 三、这个文件在整个项目里的角色

```text
tsconfig.json（本文件，基础配置）
    ├── 被 tsconfig.web.json 继承 → 检查渲染进程
    └── IDE 默认读取 → 提供代码提示

tsconfig.node.json → 单独检查主进程（无 DOM，Node 环境）
```

它是基础模板，渲染进程的检查配置继承它，IDE 也拿它当默认。主进程因为环境不同（Node 而非浏览器、无 DOM），用独立配置。

---

## 四、几个最值得记住的配置

| 配置                        | 一句话                                                 |
|-----------------------------|--------------------------------------------------------|
| `target: ES2020`            | 类型检查层面的语法级别（产物语法由 esbuild/Vite 决定） |
| `moduleResolution: Bundler` | 按打包器规则解析模块，支持省略扩展名                   |
| `isolatedModules: true`     | 每个文件独立编译，Vite 逐文件转译的前提                |
| `noEmit: true`              | tsc 只检查类型，产物交给 Vite                          |
| `jsx: react-jsx`            | 写 JSX 不用 import React                               |
| `strict: true`              | 全套严格类型检查                                       |
| `paths` + Vite alias        | 必须两边一致，否则 IDE 和构建行为割裂                  |

尤其是最后一条 `paths` 和 Vite alias 的对齐，是这个项目配置里最容易出问题的地方。
