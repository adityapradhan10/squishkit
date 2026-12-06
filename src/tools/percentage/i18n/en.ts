import type { Widen } from '../../../i18n/types';

const en = {
  title: 'Percentage calculator',
  short: 'X% of Y, what percent, percentage change, add or remove a percentage',
  description: 'Work out a percentage of a number, what percent one number is of another, the percentage change between two numbers, or a number plus or minus a percentage.',
  keywords: 'percentage calculator percent of a number what percent percentage change increase decrease discount markup percent difference',
  underTheHood: 'Plain arithmetic, rounded to 12 significant digits so you never see 0.30000000000000004. The link keeps your numbers, so you can share a calculation.',
  question: 'Question',
  modes: {
    of: 'What is X% of Y?',
    whatPercent: 'X is what percent of Y?',
    change: 'Percentage change from X to Y',
    apply: 'Y plus or minus X%',
  },
  labels: {
    of: { a: 'Percent (X)', b: 'Of the number (Y)' },
    whatPercent: { a: 'Part (X)', b: 'Whole (Y)' },
    change: { a: 'From (X)', b: 'To (Y)' },
    apply: { a: 'Percent (X)', b: 'Number (Y)' },
  },
  ofResult: '{a} of {b}',
  whatResult: '{a} as a share of {b}',
  increase: 'Increase',
  decrease: 'Decrease',
  difference: 'Difference',
  plus: '{b} plus {a}',
  minus: '{b} minus {a}',
  amount: '{a} of {b}',
  formulaLabel: 'Formula',
  formula: {
    of: 'Y × X ÷ 100',
    whatPercent: 'X ÷ Y × 100',
    change: '(Y − X) ÷ |X| × 100',
    apply: 'Y × (1 ± X ÷ 100)',
  },
  note: 'Percentage change is measured against the starting value, so going from 50 to 100 is +100% but from 100 to 50 is −50%.',
  divideByZero: 'Can’t divide by zero. Change the second number (or the starting value).',
} as const;

export type Messages = Widen<typeof en>;
export default en;
