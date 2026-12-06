import type { Messages } from './en';

/** Machine-translated. */
export default {
  title: '进制转换',
  short: '二进制、八进制、十进制、十六进制以及 2 到 36 的任意进制',
  description: '在二进制、八进制、十进制、十六进制和 2 到 36 的任意进制之间转换任意大小的整数，负数还会给出补码。',
  keywords: '进制转换 二进制 十进制 十六进制 八进制 36进制 补码 binary hex',
  underTheHood: '数字以 BigInt 读取，没有大小限制，也不会四舍五入。会识别 0x、0b、0o 等前缀，并忽略数字之间的空格、下划线和逗号。',
  number: '数字',
  from: '输入进制',
  auto: '自动识别（0x、0b、0o 或十进制）',
  binary: '二进制',
  octal: '八进制',
  decimal: '十进制',
  hex: '十六进制',
  other: '其他进制',
  fromBase: '输入的进制',
  alsoBase: '同时显示进制',
  baseN: '{n} 进制',
  group: '数字分组',
  twos: '补码，{bits} 位（{base}）',
  badDigit: '第 {position} 个字符不是该进制的数字。',
  badBase: '进制必须在 2 到 36 之间。',
  empty: '输入一个数字进行转换。',
  note: '只支持整数，小数不会被转换。',
} as const satisfies Messages;
