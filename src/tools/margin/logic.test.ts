import { describe, expect, it } from 'vitest';
import { margin } from './logic';

describe('margin', () => {
  it('from cost and price', () => {
    expect(margin('price', 75, 100)).toEqual({ cost: 75, price: 100, profit: 25, margin: 0.25, markup: 0.333333333333 });
    expect(margin('price', 120, 100)).toMatchObject({ profit: -20, margin: -0.2 });
  });
  it('price for a target margin or markup', () => {
    expect(margin('margin', 75, 25)).toMatchObject({ price: 100, profit: 25, markup: 0.333333333333 });
    expect(margin('markup', 80, 25)).toMatchObject({ price: 100, profit: 20, margin: 0.2 });
  });
  it('guards impossible inputs', () => {
    expect(margin('margin', 10, 100)).toEqual({ error: 'marginTooHigh' });
    expect(margin('price', 10, 0)).toEqual({ error: 'zeroPrice' });
    expect(margin('markup', 0, 50)).toEqual({ error: 'zeroPrice' });
    expect(margin('price', 0, 10)).toMatchObject({ margin: 1, markup: Infinity });
  });
});
