import type { Messages } from './en';
/** Machine-translated. */
export default {
  title: 'XML 格式化与校验',
  short: '缩进 XML 并检查语法错误',
  description: '检查 XML 格式并缩进嵌套元素，保留文本与标签混合的内容。',
  keywords: 'XML 格式化 校验 缩进',
  underTheHood: '浏览器在本地检查 XML。每级缩进两个空格，保留含文本、CDATA 或 xml:space 的元素。不验证架构，也不处理 DTD。',
  placeholder: '粘贴 XML 或打开 XML 文件。',
  empty: '格式化的 XML 将显示在这里。',
  valid: 'XML 格式正确',
  invalid: 'XML 格式错误。请检查结束标签、属性引号和转义字符。',
  doctype: '不支持包含 DOCTYPE 声明的文档。',
  limit: '文档过大或嵌套层级过深。',
  input: 'XML',
} as const satisfies Messages;
