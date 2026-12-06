import type { Widen } from '../../../i18n/types';

const en = {
  title: 'Loan, EMI & mortgage calculator',
  short: 'Monthly payment, total interest and an amortization schedule',
  description: 'Work out the monthly payment (EMI) and total interest for a loan or mortgage, see how extra payments help, and download the full amortization schedule.',
  keywords: 'loan calculator emi calculator mortgage calculator monthly payment amortization schedule interest home loan car loan',
  underTheHood:
    'Uses the standard fixed-rate formula with monthly compounding: payment = P × i ÷ (1 − (1 + i)^−n). Each month is rounded to cents and the last payment settles the balance exactly.',
  amount: 'Loan amount',
  rate: 'Interest rate (yearly)',
  rateHint: 'The nominal annual rate, as on your loan offer.',
  term: 'Term',
  termIn: 'Term in',
  years: 'Years',
  months: 'Months',
  extra: 'Extra payment each month',
  extraHint: 'Optional. Goes straight to the balance.',
  currency: 'Currency',
  noCurrency: 'No currency (plain numbers)',
  payment: 'Monthly payment (EMI)',
  totalInterest: 'Total interest',
  totalPaid: 'Total paid',
  payments: 'Number of payments',
  paymentsValue: '{count} ({years} y {months} m)',
  saved: 'Interest saved by extra payments',
  note: 'An estimate: fees, insurance, variable rates and your lender’s exact day-count rules are not included.',
  schedule: 'Schedule by year',
  downloadCsv: 'Download every month (CSV)',
  year: 'Year',
  csv: {
    n: 'Payment number',
    payment: 'Payment',
    interest: 'Interest',
    principal: 'Principal',
    balance: 'Balance',
  },
  errors: {
    principal: 'Enter a loan amount above zero.',
    term: 'The term must be at least one month.',
  },
} as const;

export type Messages = Widen<typeof en>;
export default en;
