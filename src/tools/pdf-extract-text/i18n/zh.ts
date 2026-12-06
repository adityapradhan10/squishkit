import type { Messages } from './en';

/** Machine-translated. */
export default {
  title: 'PDF 转文本',
  short: '逐页提取 PDF 中的全部文字，支持任何语言',
  description: '把 PDF 的文字层提取为纯文本，方便复制或下载。支持任何文字，包括印地语、阿拉伯语和中文。可选择标出每页的开头，并把换行的句子合并成段落。',
  keywords: 'pdf转文本 pdf提取文字 复制pdf文字 pdf转txt pdf文字提取',
  underTheHood:
    'pdf.js（Apache-2.0）读取每页的文字及其位置；我们根据间距加入空格、换行和段落分隔。扫描页是没有文字层的图片，因此没有可提取的文字（这里没有 OCR）。PDF 以特殊顺序存储的文字（例如某些多栏排版）可能会按该顺序输出。有些 PDF 没有记录某个字形对应哪个字符（印地语等复杂文字中常见）；这些字符无法恢复，会被略去。',
  add: '添加 PDF',
  drop: '把 PDF 文件拖到这里',
  run: '提取文字',
  pageMarkers: '标出每页的开头',
  paragraphs: '把换行的句子合并成段落',
  pageMarker: '--- 第 {n} 页 ---',
  text: '文本',
  note: '{pages, plural, other {# 页}}',
  notePartial: '{pages, plural, other {# 页}}，其中 {empty} 页没有文字',
  ocrNote: '扫描图片页面没有文字层，因此提取结果为空。识别图片中的文字（OCR）不在本工具范围内。',
  errors: {
    noText: '未找到文字。这个 PDF 可能是扫描图片，需要 OCR，而本工具不提供 OCR。',
    encrypted: '这个 PDF 需要密码才能打开。请先移除密码再试。',
    corrupt: '无法读取此文件。它可能已损坏，或并不是真正的 PDF。',
  },
} as const satisfies Messages;
