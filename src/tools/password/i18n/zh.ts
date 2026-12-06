import type { Messages } from './en';

/** Machine-translated. */
export default {
  title: '密码生成器',
  short: '用你选择的字符生成高强度随机密码，并以比特显示强度',
  description: '用小写字母、大写字母、数字和符号生成任意长度的高强度随机密码，排除容易混淆或不允许的字符，并查看密码强度。',
  keywords: '密码生成器 随机密码 强密码 安全密码 符号 数字 长度 熵',
  underTheHood: '每个字符都来自浏览器的加密安全随机数生成器（crypto.getRandomValues），并使用拒绝采样，确保没有字符被偏向。“每组至少一个”会整体重新生成直到满足条件，因此所有合格密码的概率仍然相同。不保存也不发送任何内容；关闭标签页后它们就消失了。',
  length: '长度',
  lengthHint: '4 到 128 个字符。16 个或以上是不错的默认值。',
  characters: '字符',
  sets: { lower: '小写字母（a–z）', upper: '大写字母（A–Z）', digits: '数字（0–9）', symbols: '符号（!@#$…）' },
  rules: '规则',
  requireEach: '每个所选字符组至少一个',
  avoidLookAlikes: '避免易混淆字符（I l 1 | O 0 o 和引号）',
  exclude: '永不使用这些字符',
  excludeHint: '用于拒绝某些符号的网站。不加空格直接输入，例如 <>"\'',
  results: '密码',
  strength: '{strength} · 每个约 {bits} 比特',
  strengths: { weak: '弱', fair: '一般', strong: '强', veryStrong: '非常强' },
  noChars: '没有可选的字符了。请开启一个字符组，或少排除一些字符。',
} as const satisfies Messages;
