import type { Messages } from './en';

/** Machine-translated. */
export default {
  title: 'URL 编码和解码',
  short: '为 URL 对文本做百分号编码，或解码 %20 这类文本',
  description: '为 URL 查询参数或路径、完整 URL 或表单数据对文本做百分号编码，或把它解码回来。支持所有语言和表情符号。',
  keywords: 'url 编码 解码 百分号编码 urlencode urldecode encodeURIComponent 查询字符串 %20',
  underTheHood: '文本先转为 UTF-8 字节，URL 该部分不允许的字节会按 RFC 3986 变成 %XX。解码时会指出损坏的 % 序列从哪里开始。',
  mode: '模式',
  encode: '编码',
  decode: '解码',
  inputEncode: '要编码的文本',
  inputDecode: '要解码的文本',
  placeholder: '输入或粘贴文本。',
  exampleEncode: '名字=小明 & 朋友/100% 确定?',
  exampleDecode: '%E5%90%8D%E5%AD%97%3D%E5%B0%8F%E6%98%8E%20%26%20%E6%9C%8B%E5%8F%8B',
  scope: '编码方式',
  component: 'URL 的一部分',
  url: '完整 URL',
  form: '表单数据',
  hints: {
    component: '用于查询参数值或路径片段：也会编码 / ? & = # 等字符。',
    url: '保留构成 URL 结构的字符（: / ? & = #）。',
    form: '与 URL 部分相同，但空格变为 +，就像提交 HTML 表单时一样。',
  },
  invalid: '第 {position} 个字符处的 % 序列已损坏。',
  empty: '结果显示在这里。',
} as const satisfies Messages;
