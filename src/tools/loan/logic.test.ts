import { describe, expect, it } from 'vitest';
import { amortize, byYear, monthlyPayment, toCsv } from './logic';

describe('loan', () => {
  it('matches the standard payment formula', () => {
    // 200,000 at 6% for 30 years: the textbook 1,199.10 a month.
    expect(monthlyPayment(200000, 6, 360).toFixed(2)).toBe('1199.10');
    expect(monthlyPayment(12000, 0, 12)).toBe(1000);
  });
  it('builds a schedule that pays the loan off exactly', () => {
    const r = amortize({ principal: 10000, ratePercent: 5, months: 24, extra: 0 });
    if ('error' in r) throw new Error();
    expect(r.payment).toBe(438.71);
    expect(r.periods).toHaveLength(24);
    expect(r.periods.at(-1)?.balance).toBe(0);
    const paid = r.periods.reduce((s, p) => s + p.principal, 0);
    expect(Math.round(paid * 100) / 100).toBe(10000);
    expect(r.totalPaid).toBe(Math.round((10000 + r.totalInterest) * 100) / 100);
  });
  it('extra payments shorten the loan and save interest', () => {
    const r = amortize({ principal: 200000, ratePercent: 6, months: 360, extra: 200 });
    if ('error' in r) throw new Error();
    expect(r.periods.length).toBeLessThan(300);
    expect(r.interestSaved).toBeGreaterThan(50000);
  });
  it('groups by year and exports CSV', () => {
    const r = amortize({ principal: 1200, ratePercent: 0, months: 18, extra: 0 });
    if ('error' in r) throw new Error();
    expect(byYear(r.periods)).toEqual([
      { year: 1, principal: 800.04, interest: 0, balance: 399.96 },
      { year: 2, principal: 399.96, interest: 0, balance: 0 },
    ]);
    expect(toCsv(r.periods.slice(0, 1), ['n', 'payment', 'interest', 'principal', 'balance'])).toBe('n,payment,interest,principal,balance\n1,66.67,0.00,66.67,1133.33\n');
  });
  it('rejects empty loans', () => {
    expect(amortize({ principal: 0, ratePercent: 5, months: 12, extra: 0 })).toEqual({ error: 'principal' });
    expect(amortize({ principal: 100, ratePercent: 5, months: 0, extra: 0 })).toEqual({ error: 'term' });
  });
});
