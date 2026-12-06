import { describe, expect, it } from 'vitest';
import { readQuery, writeQuery } from './calculator-state';

const specs = {
  amount: { kind: 'number', min: 0, max: 1e9 },
  rate: { kind: 'number', min: 0, max: 100 },
  period: { kind: 'choice', options: ['month', 'year'] },
  round: { kind: 'boolean' },
} as const;
const defaults = { amount: 1000, rate: 5, period: 'year', round: false };

describe('calculator query state', () => {
  it('reads known, valid values and keeps defaults otherwise', () => {
    expect(readQuery(specs, defaults, '?amount=2500&period=month&round=1&evil=<script>')).toEqual({ amount: 2500, rate: 5, period: 'month', round: true });
    expect(readQuery(specs, defaults, '?amount=abc&rate=&period=week&round=yes')).toEqual(defaults);
  });
  it('clamps numbers to their range', () => {
    expect(readQuery(specs, defaults, '?rate=250&amount=-3')).toMatchObject({ rate: 100, amount: 0 });
    expect(readQuery(specs, defaults, '?amount=Infinity')).toMatchObject({ amount: 1000 });
  });
  it('writes only what differs from the defaults', () => {
    expect(writeQuery(specs, defaults, defaults)).toBe('');
    expect(writeQuery(specs, defaults, { ...defaults, rate: 7.5, round: true })).toBe('?rate=7.5&round=1');
  });
  it('round-trips', () => {
    const v = { amount: 12.5, rate: 0, period: 'month', round: true };
    expect(readQuery(specs, defaults, writeQuery(specs, defaults, v))).toEqual(v);
  });
});

describe('date fields', () => {
  const dSpecs = { start: { kind: 'date' } } as const;
  it('accepts real dates only', () => {
    expect(readQuery(dSpecs, { start: '' }, '?start=2024-02-29')).toEqual({ start: '2024-02-29' });
    expect(readQuery(dSpecs, { start: '' }, '?start=2023-02-29')).toEqual({ start: '' });
    expect(readQuery(dSpecs, { start: '' }, '?start=tomorrow')).toEqual({ start: '' });
    expect(readQuery(dSpecs, { start: '' }, '?start=0099-03-01')).toEqual({ start: '0099-03-01' });
    expect(readQuery(dSpecs, { start: '' }, '?start=0000-01-01')).toEqual({ start: '' });
    expect(writeQuery(dSpecs, { start: '' }, { start: '2024-12-04' })).toBe('?start=2024-12-04');
  });
});
