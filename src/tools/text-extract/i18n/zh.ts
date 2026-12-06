import type { Messages } from './en';

/** Machine-translated. */
export default {
  title: '提取邮箱、链接等',
  short: '从文本中提取邮箱、网址、电话号码、数字、话题标签和 @提及',
  description: '粘贴任意文本，列出其中的邮箱地址、链接、电话号码、数字、话题标签或 @提及，可选择去除重复。',
  keywords: '提取邮箱 提取链接 网址 电话号码 话题标签 提及 数字 文本提取',
  underTheHood: '简单、明确的规则边输入边运行。电话号码需要 7 到 15 位数字，日期会被跳过；数字按原样列出，支持各种数字写法。',
  input: '文本',
  placeholder: '粘贴文本、HTML 或 CSV，或拖入文件。',
  options: '选项',
  unique: '去除重复',
  sort: '按 A → Z 排序',
  find: '查找',
  kinds: {
    emails: '邮箱',
    urls: '链接',
    phones: '电话号码',
    numbers: '数字',
    hashtags: '话题标签',
    mentions: '@提及',
  },
  found: '{count, plural, =0 {未找到} other {找到 # 个}}',
  empty: '找到的内容显示在这里。',
} as const satisfies Messages;
