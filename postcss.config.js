// PostCSS 配置：Vite 构建时自动读取，CSS 会依次经过这里的插件处理
module.exports = {
  plugins: {
    // 展开 index.css 里的 @tailwind 指令，扫描源码类名并生成对应 CSS
    tailwindcss: {},
    // 根据 browserslist 自动补全浏览器厂商前缀（如 -webkit-）
    autoprefixer: {}
  }
}
