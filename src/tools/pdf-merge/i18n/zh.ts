import type { Messages } from './en';

/** Machine-translated. */
export default {
  title: '合并 PDF',
  short: '按任意顺序把多个 PDF 文件合成一个',
  description: '把多个 PDF 文件合并成一个文档。按你想要的顺序排列；页面原样复制，文字保持清晰、可选中。',
  keywords: '合并 pdf 拼接 组合 多个 pdf 合成一个 文档',
  underTheHood: 'pdf-lib 在后台 Worker 中把每个文件的页面复制到新的 PDF，页面内容不会重新渲染。原文件的书签、表单字段、标题和作者都不会带过来。',
  add: '添加 PDF',
  drop: '把 PDF 文件拖到这里',
  run: '合并 PDF',
  addMore: '请至少再添加一个 PDF 才能合并。',
  orderHint: '文件按从上到下的顺序合并。用箭头调整顺序。',
  errors: {
    encrypted: '其中一个文件需要密码才能打开。请先移除密码再试。',
    corrupt: '无法读取其中一个文件，它可能已损坏，或者并不是真正的 PDF。',
    empty: '没有可合并的页面。',
  },
} as const satisfies Messages;
