/** Margin (profit ÷ price) and markup (profit ÷ cost), from any two of cost, price and rate. */
export const modes = ['price', 'margin', 'markup'] as const;
export type Mode = (typeof modes)[number];

export type MarginResult = { cost: number; price: number; profit: number; margin: number; markup: number } | { error: 'zeroPrice' | 'marginTooHigh' };

const r = (n: number) => Number(n.toPrecision(12));

/**
 * mode 'price': you know cost and price. 'margin': cost and the margin you want (as a percent).
 * 'markup': cost and the markup you want. Margins and markups come back as fractions (0.25 = 25%).
 */
export function margin(mode: Mode, cost: number, value: number): MarginResult {
  let price: number;
  if (mode === 'price') price = value;
  else if (mode === 'margin') {
    if (value >= 100) return { error: 'marginTooHigh' };
    price = cost / (1 - value / 100);
  } else price = cost * (1 + value / 100);
  const profit = price - cost;
  if (price === 0) return { error: 'zeroPrice' };
  return { cost, price: r(price), profit: r(profit), margin: r(profit / price), markup: cost === 0 ? Infinity : r(profit / cost) };
}
