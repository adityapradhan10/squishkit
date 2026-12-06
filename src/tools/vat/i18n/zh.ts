import type { Messages } from './en';

/** Machine-translated. */
export default {
  title: '增值税、GST 和销售税计算器',
  short: '按你输入的税率给价格加税或扣税',
  description: '按你输入的任意税率，给不含税价格加上增值税、GST 或销售税，或算出含税价格中包含的税额。',
  keywords: '增值税计算器 vat gst 销售税 加税 扣税 含税价 不含税价 税额',
  underTheHood: '含税价 = 不含税价 × (1 + 税率)；不含税价 = 含税价 ÷ (1 + 税率)。金额会四舍五入到分（一半时远离零），可以关闭。',
  direction: '我有',
  add: '不含税价格（加税）',
  remove: '含税价格（扣税）',
  net: '不含税价格',
  gross: '含税价格',
  tax: '税额',
  rate: '税率',
  rateHint: '税率会变化并因商品而异，请以税务机关为准。',
  currency: '货币',
  noCurrency: '无货币（普通数字）',
  round: '四舍五入到分',
  note: '工具不内置任何税率。税率会变，并因国家、地区和商品而不同，所以税率总是由你输入。',
  badRate: '税率必须大于 −100%。',
} as const satisfies Messages;
