import type { Messages } from './en';

/** Machine-translated. */
export default {
  title: '百分比计算器',
  short: 'Y 的 X%、占百分之几、变化百分比、加上或减去百分比',
  description: '计算一个数的百分比、一个数占另一个数的百分之几、两个数之间的变化百分比，或一个数加上或减去某个百分比。',
  keywords: '百分比计算器 百分比 占比 变化率 增长率 下降 折扣 加价',
  underTheHood: '简单的算术，四舍五入到 12 位有效数字，所以不会出现 0.30000000000000004。链接会保存你的数字，方便分享计算结果。',
  question: '问题',
  modes: {
    of: 'Y 的 X% 是多少？',
    whatPercent: 'X 占 Y 的百分之几？',
    change: '从 X 到 Y 的变化百分比',
    apply: 'Y 加上或减去 X%',
  },
  labels: {
    of: { a: '百分比（X）', b: '数值（Y）' },
    whatPercent: { a: '部分（X）', b: '整体（Y）' },
    change: { a: '从（X）', b: '到（Y）' },
    apply: { a: '百分比（X）', b: '数值（Y）' },
  },
  ofResult: '{b} 的 {a}',
  whatResult: '{a} 占 {b} 的比例',
  increase: '增加',
  decrease: '减少',
  difference: '差值',
  plus: '{b} 加 {a}',
  minus: '{b} 减 {a}',
  amount: '{b} 的 {a}',
  formulaLabel: '公式',
  formula: {
    of: 'Y × X ÷ 100',
    whatPercent: 'X ÷ Y × 100',
    change: '(Y − X) ÷ |X| × 100',
    apply: 'Y × (1 ± X ÷ 100)',
  },
  note: '变化百分比以起始值为基准，所以从 50 到 100 是 +100%，而从 100 到 50 是 −50%。',
  divideByZero: '不能除以零。请修改第二个数（或起始值）。',
} as const satisfies Messages;
