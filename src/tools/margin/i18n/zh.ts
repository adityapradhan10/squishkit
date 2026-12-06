import type { Messages } from './en';

/** Machine-translated. */
export default {
  title: '利润率和加价率计算器',
  short: '根据成本计算利润率、加价率和售价',
  description: '根据成本和售价计算利润率和加价率，或计算达到目标利润率或加价率所需的售价。',
  keywords: '利润率计算器 加价率 毛利率 售价 成本定价 商业',
  underTheHood: '利润率是利润除以售价；加价率是利润除以成本。金额按浏览器的货币格式显示，不使用汇率。',
  know: '我知道',
  modes: {
    price: '成本和售价',
    margin: '成本和目标利润率',
    markup: '成本和目标加价率',
  },
  cost: '成本',
  valueLabel: {
    price: '售价',
    margin: '利润率',
    markup: '加价率',
  },
  currency: '货币',
  noCurrency: '无货币（普通数字）',
  price: '售价',
  profit: '利润',
  margin: '利润率',
  markup: '加价率',
  note: '25% 的利润率相当于 33.3% 的加价率：同样的利润，一个按售价衡量，一个按成本衡量。',
  errors: {
    zeroPrice: '售价为零，无法计算利润率。',
    marginTooHigh: '利润率必须低于 100%：利润不可能等于全部售价。',
  },
} as const satisfies Messages;
