import type { Messages } from './en';

/** Machine-translated. */
export default {
  title: '密码短语生成器',
  short: '由多个随机单词组成的密码短语（diceware），强度高又好输入',
  description: '用随机英文单词生成 diceware 风格的密码短语：长、强，而且比一堆符号好记、好输入得多。',
  keywords: '密码短语生成器 diceware 随机单词 好记的密码 eff 单词表 passphrase',
  underTheHood: '单词由浏览器的加密安全随机数生成器从 EFF Large Wordlist（7,776 个单词，CC BY 3.0 US，电子前哨基金会）中抽取，因此每个单词约增加 12.9 比特。强度的计算假设攻击者知道单词表和你的设置，强度只来自随机选择。单词表目前只有英文。不保存也不发送任何内容。',
  words: '单词数量',
  wordsHint: '3 到 20 个。六个单词是很强的默认值。',
  separator: '单词之间',
  separators: { space: '空格', hyphen: '连字符（-）', dot: '点（.）', underscore: '下划线（_）', none: '无' },
  extras: '附加选项',
  capitalize: '每个单词首字母大写',
  addDigit: '给其中一个单词加一位数字（用于要求数字的网站）',
  results: '密码短语',
  strength: '{strength} · 每个约 {bits} 比特',
  strengths: { weak: '弱', fair: '一般', strong: '强', veryStrong: '非常强' },
} as const satisfies Messages;
