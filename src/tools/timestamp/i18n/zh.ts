import type { Messages } from './en';

/** Machine-translated. */
export default {
  title: 'Unix 时间戳转换',
  short: '纪元秒或毫秒与日期互转，支持任意时区',
  description: '把以秒、毫秒、微秒或纳秒表示的 Unix 时间戳转换为任意时区的可读日期，或把日期转换为时间戳。',
  keywords: 'unix 时间戳 转换 epoch 纪元时间 时间戳转日期 日期转时间戳 毫秒 iso 8601 utc 时区',
  underTheHood: '单位根据数字大小推断（也可以手动设置）。也能读取 ISO 8601 或 RFC 2822 格式的日期。时区来自浏览器的时区数据库，因此会按具体日期应用夏令时。',
  input: '时间戳或日期',
  inputHint: '例如 {examples}。',
  useNow: '使用当前时间',
  unit: '数字单位',
  auto: '自动识别',
  seconds: '秒',
  milliseconds: '毫秒',
  microseconds: '微秒',
  nanoseconds: '纳秒',
  zone: '时区',
  isoUtc: 'ISO 8601（UTC）',
  isoZone: 'ISO 8601（所选时区）',
  readable: '日期和时间',
  http: 'HTTP 日期（RFC 7231）',
  relative: '距现在',
  detected: {
    s: '按秒读取。',
    ms: '按毫秒读取。',
    us: '按微秒读取。',
    ns: '按纳秒读取。',
  },
  invalid: '这不是本工具能读取的时间戳或日期。试试 ISO 8601 格式，例如 2024-12-04T15:30:00Z。',
  range: '超出了浏览器能显示的日期范围（前后约 27 万年）。',
  empty: '输入时间戳或日期。',
} as const satisfies Messages;
