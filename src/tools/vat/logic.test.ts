import { describe, expect, it } from 'vitest';
import { vat } from './logic';

describe('vat', () => {
  it('adds tax to a net amount', () => {
    expect(vat(100, 20, 'add')).toEqual({ net: 100, tax: 20, gross: 120 });
    expect(vat(19.99, 18, 'add')).toEqual({ net: 19.99, tax: 3.6, gross: 23.59 });
  });
  it('takes tax out of a gross amount', () => {
    expect(vat(120, 20, 'remove')).toEqual({ net: 100, tax: 20, gross: 120 });
    expect(vat(100, 7.7, 'remove')).toEqual({ net: 92.85, tax: 7.15, gross: 100 });
  });
  it('rounds halves away from zero, or keeps precision', () => {
    expect(vat(0.25, 10, 'add').valueOf()).toEqual({ net: 0.25, tax: 0.03, gross: 0.28 });
    expect(vat(0.25, 10, 'add', false)).toEqual({ net: 0.25, tax: 0.025, gross: 0.275 });
    // 10.05 × 10% = 1.005, stored as 1.00499999…; still a half cent, so it rounds up.
    expect(vat(10.05, 10, 'add')).toEqual({ net: 10.05, tax: 1.01, gross: 11.06 });
    expect(vat(1.45, 10, 'add')).toMatchObject({ tax: 0.15 });
    expect(vat(-10.05, 10, 'add')).toEqual({ net: -10.05, tax: -1.01, gross: -11.06 });
    expect(vat(123456789.05, 10, 'add')).toEqual({ net: 123456789.05, tax: 12345678.91, gross: 135802467.96 });
  });
  it('handles zero and rejects impossible rates', () => {
    expect(vat(0, 20, 'add')).toEqual({ net: 0, tax: 0, gross: 0 });
    expect(vat(100, -100, 'remove')).toEqual({ error: 'rate' });
  });
});
