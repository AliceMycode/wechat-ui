import { react } from 'eslint-config-ali'
import eslintConfigPrettier from 'eslint-config-prettier/flat'
import tseslint from 'typescript-eslint'

export default [
  {
    ignores: ['out/**', 'dist/**', 'release/**', 'node_modules/**']
  },
  ...react,
  // 关闭与 Prettier 冲突的格式规则，格式交给 Prettier
  eslintConfigPrettier,
  {
    // 放宽阿里规约中与常见 React / TS 写法冲突的规则
    files: ['**/*.{ts,tsx}'],
    plugins: {
      '@typescript-eslint': tseslint.plugin
    },
    languageOptions: {
      parserOptions: {
        // 项目使用 tsconfig.json（渲染进程）+ tsconfig.node.json（主进程/preload），
        // 显式声明，避免 typed-lint 找不到 preload / main 文件
        projectService: false,
        project: ['./tsconfig.json', './tsconfig.node.json'],
        tsconfigRootDir: import.meta.dirname
      }
    },
    rules: {
      // 允许用 void 标记「有意忽略的 Promise」（含箭头函数返回表达式）
      'no-void': 'off',
      // Promise<void> / request<void> 等泛型中的 void 属正常用法
      '@typescript-eslint/no-invalid-void-type': 'off',
      // 允许对对象字面量使用 as 断言（如 WebkitAppRegion）
      '@typescript-eslint/consistent-type-assertions': [
        'error',
        { assertionStyle: 'as', objectLiteralTypeAssertions: 'allow' }
      ],
      // JSX 内联三元标签可读性尚可
      'no-nested-ternary': 'off',
      // zustand 惯用法：直接修改 draft state
      'no-param-reassign': ['error', { props: false }],
      // 内联事件处理函数在 React 中很常见
      'react/jsx-no-bind': 'off',
      'prefer-destructuring': 'off',
      // 项目统一用方括号访问 env（process.env['KEY']），不强制点号
      '@typescript-eslint/dot-notation': 'off'
    }
  }
]
