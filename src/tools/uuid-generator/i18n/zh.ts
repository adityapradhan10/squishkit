import type { Messages } from './en';

/** Machine-translated. */
export default {
  title: 'UUID 和 ULID 生成器',
  short: '随机 UUID v4、按时间排序的 UUID v7 和 ULID',
  description: '批量生成随机 UUID（v4）、按时间排序的 UUID（v7）或 ULID，然后复制或下载。',
  keywords: 'uuid guid ulid 唯一 标识符 随机 v4 v7 生成',
  underTheHood: 'ID 由浏览器的加密随机数生成器（crypto.getRandomValues）生成。UUID v7 和 ULID 遵循 RFC 9562 和 ULID 规范，即使在同一毫秒内生成多个也能保持顺序。',
  kind: '类型',
  uuid4: 'UUID v4（随机）',
  uuid7: 'UUID v7（按时间排序）',
  uuid4Hint: '122 位随机数。不在意顺序时的常用选择。',
  uuid7Hint: '以当前时间开头，新 ID 排在旧 ID 之后。适合用作数据库主键。',
  ulidHint: '26 个字符，时间在前，无连字符。按创建时间排序。',
  upper: '大写',
  hyphens: '包含连字符',
} as const satisfies Messages;
