import type { Messages } from './en';

/** Machine-translated. */
export default {
  title: '文案格式化',
  short: '整理话题标签和换行，并检查各平台的长度限制',
  description: '格式化社交媒体文案：去除重复的话题标签、把它们移到末尾、保留空行，并查看帖子在 X、Bluesky、Threads、Mastodon、Instagram 和 LinkedIn 上的长度。',
  keywords: '文案格式化 字数统计 社交媒体 帖子长度 话题标签 换行 instagram x twitter bluesky threads linkedin',
  underTheHood: '各平台计数方式不同：X 把中文、日文、韩文和表情符号算作 2，每个链接算作 23；Mastodon 把链接算作 23；其他平台按看到的字符计数。限制为普通账号的标准，于 2026 年 12 月核对。',
  input: '文案',
  placeholder: '粘贴或撰写你的帖子。',
  format: '格式',
  dedupeTags: '去除重复的话题标签',
  tagsToEnd: '把话题标签移到末尾',
  keepBlankLines: '在会删除空行的应用中保留空行（添加一个不可见字符）',
  limits: '各平台长度',
  platform: '平台',
  length: '长度',
  platforms: {
    x: 'X（免费账号）',
    bluesky: 'Bluesky',
    threads: 'Threads',
    mastodon: 'Mastodon（默认服务器限制）',
    instagram: 'Instagram 文案',
    linkedin: 'LinkedIn 帖子',
  },
  fits: '未超限',
  over: '超出 {count}',
  tagsOver: '话题标签超过 {max} 个',
  fold: '“更多”之前显示的前 {count} 个字符：',
  limitsNote: '限制会变化。X 付费账号和部分 Mastodon 服务器允许更长的帖子。',
  empty: '格式化后的文案及其在各平台的长度显示在这里。',
} as const satisfies Messages;
