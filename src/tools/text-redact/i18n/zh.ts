import type { Messages } from './en';

/** Machine-translated. */
export default {
  title: '文本脱敏',
  short: '隐藏文本中的邮箱、电话、卡号、证件号和姓名',
  description: '分享前隐藏文本中的个人信息：邮箱、电话号码、银行卡和账户号码、证件号码、IP 地址、链接，以及你列出的任何姓名或词语。',
  keywords: '文本脱敏 匿名化 隐藏个人信息 遮盖 邮箱 电话 银行卡 iban 身份证 去除姓名',
  underTheHood: '卡号必须通过 Luhn 校验，IBAN 必须通过 mod-97 校验，所以随机数字不会被误改。证件号码涵盖美国 SSN、英国国民保险号以及印度 PAN 和 Aadhaar 格式。你列出的词语匹配时不区分大小写。',
  input: '文本',
  placeholder: '粘贴要脱敏的文本，或拖入文件。',
  hide: '隐藏',
  kinds: {
    cards: '银行卡号',
    ibans: '银行账号（IBAN）',
    ids: '证件号码（SSN、NI、PAN、Aadhaar）',
    emails: '邮箱地址',
    urls: '链接',
    ips: 'IP 地址',
    phones: '电话号码',
    custom: '你的词语',
  },
  terms: '同时隐藏这些词',
  termsHint: '姓名、地点、项目名称……用逗号分隔。',
  style: '替换为',
  styleLabel: '标签，例如 [EMAIL]',
  styleBlocks: '方块 ████',
  styleStars: '星号 *****',
  total: '{count, plural, =0 {没有找到需要隐藏的内容} other {已隐藏 # 项}}',
  check: '写法特殊的内容可能会被漏掉。分享前请检查结果。',
  empty: '脱敏后的文本显示在这里。',
} as const satisfies Messages;
