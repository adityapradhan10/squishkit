import type { Messages } from './en';

/** Machine-translated. */
export default {
  title: '拆分 PDF',
  short: '提取页面，或把 PDF 拆成多个文件',
  description: '点击缩略图或输入页码范围来选择 PDF 页面，然后保存为一个新 PDF、每页一个 PDF，或每个文件固定页数。',
  keywords: '拆分 pdf 提取页面 分割 pdf 删除页面 页码范围 切分',
  underTheHood: 'pdf.js 绘制页面缩略图；pdf-lib 在后台 Worker 中把选中的页面复制到新的 PDF。页面不会重新渲染，文字保持清晰、可选中。',
  add: '添加 PDF',
  drop: '把 PDF 拖到这里',
  run: '拆分 PDF',
  mode: '生成什么',
  extract: '一个包含所选页面的 PDF',
  each: '每个所选页面单独一个 PDF',
  chunks: '每个文件固定页数',
  chunk: '每个文件的页数',
  pages: '页面',
  pagesHint: '例如 1-3, 5, 8-。点击缩略图选择页面；按住 Shift 点击可选择范围。',
  selectedCount: '{count, plural, other {已选 # 页}}',
  all: '全选',
  none: '清空',
  thumbs: {
    page: '第 {n} 页',
    loading: '正在加载页面…',
    encrypted: '这个 PDF 需要密码才能打开，因此无法显示页面。',
    corrupt: '无法读取这个 PDF，它可能已损坏。',
  },
  rangeErrors: {
    syntax: '“{token}”不是页码或页码范围。',
    range: '第 {token} 页不存在。这个 PDF 共有 {total} 页。',
  },
  errors: {
    encrypted: '这个 PDF 需要密码才能打开。请先移除密码再试。',
    corrupt: '无法读取这个 PDF，它可能已损坏，或者并不是真正的 PDF。',
    empty: '所选页面在这个 PDF 中都不存在。',
    noPages: '请先至少选择一页。',
  },
} as const satisfies Messages;
