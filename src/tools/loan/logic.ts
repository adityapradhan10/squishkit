/** Fixed-rate loan amortization (monthly payments), with optional extra payments. */
export interface LoanInput {
  principal: number;
  /** Nominal yearly rate in percent, compounded monthly. */
  ratePercent: number;
  months: number;
  /** Paid on top of every regular payment, straight off the balance. */
  extra: number;
}

export interface Period {
  n: number;
  payment: number;
  interest: number;
  principal: number;
  balance: number;
}

export interface LoanResult {
  payment: number;
  periods: Period[];
  totalInterest: number;
  totalPaid: number;
  /** Interest the extra payments save, compared with no extra. */
  interestSaved: number;
}

const cents = (n: number) => Math.round(n * 100) / 100;

export function monthlyPayment(principal: number, ratePercent: number, months: number): number {
  const i = ratePercent / 100 / 12;
  if (months <= 0) return 0;
  if (i === 0) return principal / months;
  return (principal * i) / (1 - (1 + i) ** -months);
}

function schedule(p: LoanInput, payment: number): Period[] {
  const i = p.ratePercent / 100 / 12;
  const out: Period[] = [];
  let balance = p.principal;
  for (let n = 1; balance > 0.005 && n <= p.months; n++) {
    const interest = cents(balance * i);
    let pay = cents(payment + p.extra);
    // The last payment only covers what's left.
    if (pay > balance + interest || n === p.months) pay = cents(balance + interest);
    const principal = cents(pay - interest);
    balance = cents(balance - principal);
    out.push({ n, payment: pay, interest, principal, balance: Math.max(0, balance) });
  }
  return out;
}

export function amortize(p: LoanInput): LoanResult | { error: 'term' | 'principal' } {
  if (p.months < 1) return { error: 'term' };
  if (p.principal <= 0) return { error: 'principal' };
  const payment = cents(monthlyPayment(p.principal, p.ratePercent, p.months));
  const periods = schedule(p, payment);
  const totalInterest = cents(periods.reduce((s, x) => s + x.interest, 0));
  const base = p.extra > 0 ? cents(schedule({ ...p, extra: 0 }, payment).reduce((s, x) => s + x.interest, 0)) : totalInterest;
  return { payment, periods, totalInterest, totalPaid: cents(p.principal + totalInterest), interestSaved: cents(base - totalInterest) };
}

export interface YearRow {
  year: number;
  principal: number;
  interest: number;
  balance: number;
}

export function byYear(periods: readonly Period[]): YearRow[] {
  const rows: YearRow[] = [];
  for (const p of periods) {
    const year = Math.ceil(p.n / 12);
    const row = rows[year - 1] ?? (rows[year - 1] = { year, principal: 0, interest: 0, balance: 0 });
    row.principal = cents(row.principal + p.principal);
    row.interest = cents(row.interest + p.interest);
    row.balance = p.balance;
  }
  return rows;
}

export function toCsv(periods: readonly Period[], header: readonly [string, string, string, string, string]): string {
  return [header.join(','), ...periods.map((p) => [p.n, p.payment.toFixed(2), p.interest.toFixed(2), p.principal.toFixed(2), p.balance.toFixed(2)].join(','))].join('\n') + '\n';
}
