/** The four everyday percentage questions. Pure; formatting happens in the UI. */
export const modes = ['of', 'whatPercent', 'change', 'apply'] as const;
export type Mode = (typeof modes)[number];

export type Answer =
  | { mode: 'of'; value: number }
  | { mode: 'whatPercent'; percent: number }
  | { mode: 'change'; percent: number; difference: number }
  | { mode: 'apply'; increased: number; decreased: number; amount: number }
  | { error: 'divideByZero' };

/** Removes float noise like 0.1 + 0.2 = 0.30000000000000004 (keeps 12 significant digits). */
export const clean = (n: number) => (Number.isFinite(n) ? Number(n.toPrecision(12)) : n);

export function percentage(mode: Mode, a: number, b: number): Answer {
  switch (mode) {
    case 'of':
      return { mode, value: clean((a / 100) * b) };
    case 'whatPercent':
      return b === 0 ? { error: 'divideByZero' } : { mode, percent: clean((a / b) * 100) };
    case 'change':
      return a === 0 ? { error: 'divideByZero' } : { mode, percent: clean(((b - a) / Math.abs(a)) * 100), difference: clean(b - a) };
    case 'apply': {
      const amount = clean((b * a) / 100);
      return { mode, increased: clean(b + amount), decreased: clean(b - amount), amount };
    }
  }
}
