import type { Messages } from './en';

/** Machine-translated. */
export default {
  title: 'Markdown ⇄ HTML 转换器',
  short: '将 Markdown 转为干净的 HTML 并实时预览，或将 HTML 转回 Markdown',
  description: '将 Markdown 转换为 HTML（支持 GitHub 风格的表格、删除线和任务列表）并安全地实时预览，或将网页、邮件中的 HTML 转回整洁的 Markdown。',
  keywords: 'markdown 转 html html 转 markdown 转换器 md 转 html 预览 github markdown 表格 readme html 转 md markdown to html',
  underTheHood: 'Markdown 由 markdown-it（MIT）渲染，遵循 CommonMark 以及 GitHub 的表格和删除线。除非你允许，Markdown 中的 HTML 会显示为文本，javascript: 链接会被去除。预览运行在沙盒框架中，无法执行脚本，也无法从互联网加载任何内容。HTML 由 turndown（MIT）转换为 Markdown，脚本和样式会被移除。',
  input: 'Markdown 或 HTML',
  placeholder: '粘贴 Markdown 或 HTML，或拖入 .md / .html 文件…',
  direction: '转换',
  auto: '自动识别',
  toHtml: 'Markdown → HTML',
  toMarkdown: 'HTML → Markdown',
  linkify: '将普通网址转为链接',
  breaks: '把单个换行当作换行',
  html: '允许 Markdown 中包含 HTML',
  page: '完整 HTML 页面（含 <head>）',
  bullet: '列表符号',
  empty: '粘贴 Markdown 或 HTML 即可转换。',
  madeHtml: 'Markdown → HTML',
  madeMarkdown: 'HTML → Markdown',
  tooSlow: '耗时过长或内存不足。请尝试更小的输入。',
  preview: '预览',
  previewNote: '这里不会加载网络图片；任何内容都不会离开你的设备。',
  untitled: '文档',
} as const satisfies Messages;
