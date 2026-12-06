/**
 * Sales tax both ways. Rates are always typed by the user: tax rates change and vary by product,
 * so no table of rates ships with the tool.
 */
export type Direction = 'add' | 'remove';

export interface VatResult {
  net: number;
  tax: number;
  gross: number;
}

/** Drops binary noise such as 1.005 * 100 = 100.49999999999999 before rounding. */
const clean = (n: number) => Number(n.toPrecision(12));

/** Rounds to cents (half away from zero) only when asked; otherwise keeps 12 significant digits. */
const round = (n: number, cents: boolean) => (cents ? (Math.sign(n) * Math.round(clean(Math.abs(n) * 100))) / 100 : clean(n));

export function vat(amount: number, ratePercent: number, direction: Direction, roundCents = true): VatResult | { error: 'rate' } {
  if (ratePercent <= -100) return { error: 'rate' };
  const rate = ratePercent / 100;
  if (direction === 'add') {
    const tax = round(amount * rate, roundCents);
    return { net: amount, tax, gross: round(amount + tax, roundCents) };
  }
  const net = round(amount / (1 + rate), roundCents);
  return { net, tax: round(amount - net, roundCents), gross: amount };
}
