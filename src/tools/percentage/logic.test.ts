import { describe, expect, it } from 'vitest';
import { percentage } from './logic';

describe('percentage', () => {
  it('X% of Y', () => {
    expect(percentage('of', 15, 80)).toEqual({ mode: 'of', value: 12 });
    expect(percentage('of', 0.1, 3)).toEqual({ mode: 'of', value: 0.003 });
    expect(percentage('of', 33.3333, 0)).toEqual({ mode: 'of', value: 0 });
  });
  it('X is what % of Y', () => {
    expect(percentage('whatPercent', 12, 80)).toEqual({ mode: 'whatPercent', percent: 15 });
    expect(percentage('whatPercent', 1, 3)).toEqual({ mode: 'whatPercent', percent: 33.3333333333 });
    expect(percentage('whatPercent', 5, 0)).toEqual({ error: 'divideByZero' });
  });
  it('change from X to Y, including from a negative start', () => {
    expect(percentage('change', 80, 100)).toEqual({ mode: 'change', percent: 25, difference: 20 });
    expect(percentage('change', 100, 80)).toEqual({ mode: 'change', percent: -20, difference: -20 });
    expect(percentage('change', -50, -25)).toEqual({ mode: 'change', percent: 50, difference: 25 });
    expect(percentage('change', 0, 10)).toEqual({ error: 'divideByZero' });
  });
  it('Y increased and decreased by X%', () => {
    expect(percentage('apply', 20, 50)).toEqual({ mode: 'apply', increased: 60, decreased: 40, amount: 10 });
    expect(percentage('apply', 0.1, 0.2)).toEqual({ mode: 'apply', increased: 0.2002, decreased: 0.1998, amount: 0.0002 });
  });
});
