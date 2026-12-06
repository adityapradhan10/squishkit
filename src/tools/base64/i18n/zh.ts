import type { Messages } from './en';

/** Machine-translated. */
export default {
  title: 'Base64 编码和解码',
  short: '文本或文件与 Base64 互转，标准或 URL 安全格式',
  description: '把文本或任意文件编码为 Base64（或 data: URL），或把 Base64 解码回文本或可下载的文件。支持 URL 安全的 Base64 和缺失的填充。',
  keywords: 'base64 编码 解码 base64url data url 文件转 base64 图片转 base64 atob btoa',
  underTheHood: '文本按 UTF-8 编码，所以任何语言都可以。文件按原始字节读取。解码时接受两种字母表、换行和缺失的“=”填充，并通过开头字节识别常见文件类型。',
  mode: '模式',
  encode: '编码',
  decode: '解码',
  options: '选项',
  inputEncode: '要编码的文本',
  inputDecode: '要解码的 Base64',
  placeholderEncode: '输入或粘贴文本，或拖入任意文件。',
  placeholderDecode: '粘贴 Base64 或 data: URL。',
  urlSafe: 'URL 安全（用 - 和 _ 代替 + 和 /，无填充）',
  wrap: '每 76 个字符换行',
  dataUrl: '输出为 data: URL',
  fileHint: '要编码文件，可以把它拖到页面任意位置，或在上方选择。',
  removeFile: '移除文件',
  invalid: '这不是有效的 Base64（第 {position} 个字符有问题）。',
  binary: '二进制数据：{type}，{size}',
  unknownType: '未知类型',
  previewAlt: '解码后的图片',
  empty: '结果显示在这里。',
} as const satisfies Messages;
