// Tailwind CSS 配置
/** @type {import('tailwindcss').Config} */
module.exports = {
  // 暗黑模式使用 class 策略：由主题切换逻辑给 <html> 加/去掉 .dark 类来启用。
  // （'media' 策略只能跟随系统，无法手动切换，不满足需求）
  darkMode: 'class',
  // 告诉 Tailwind 扫描哪些文件里的类名，只生成用到的 CSS，避免产物膨胀
  content: ['./src/renderer/index.html', './src/renderer/src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      // 扩展微信品牌色，可直接使用 bg-wechat-green、text-wechat-red 等类名
      colors: {
        wechat: {
          green: '#07c160',
          'green-hover': '#06ad56',
          red: '#fa5151'
        }
      },
      // 默认间距刻度是 1(4px)、1.5(6px)，扩展 1.3 = 0.325rem(5.2px)
      spacing: {
        1.3: '0.325rem'
      }
    }
  },
  // 挂载 Tailwind官方/第三方插件（forms表单重置、typography 富文本排版等）
  plugins: []
}
