import { describe, expect, it } from 'vitest';
import { addTo, difference, longDate, parseIso, toIso, type Ymd } from './logic';

const d = (s: string) => parseIso(s) as Ymd;

describe('difference', () => {
  it('years, months and days like a calendar', () => {
    expect(difference(d('2020-01-31'), d('2024-03-01'))).toMatchObject({ sign: 1, years: 4, months: 1, days: 1, totalDays: 1491 });
    expect(difference(d('2024-01-15'), d('2024-01-15'))).toMatchObject({ years: 0, months: 0, days: 0, totalDays: 0 });
    expect(difference(d('2024-03-10'), d('2024-01-15'))).toMatchObject({ sign: -1, months: 1, days: 24, totalDays: 55 });
  });
  it('is not shifted by daylight saving time', () => {
    expect(difference(d('2024-03-09'), d('2024-03-11')).totalDays).toBe(2);
    expect(difference(d('2024-10-26'), d('2024-10-28')).totalDays).toBe(2);
  });
  it('weeks and business days (Mon–Fri), optionally including the end', () => {
    // Mon 2 Dec 2024 → Mon 9 Dec 2024
    expect(difference(d('2024-12-02'), d('2024-12-09'))).toMatchObject({ weeks: 1, weekDays: 0, businessDays: 5 });
    expect(difference(d('2024-12-02'), d('2024-12-09'), true)).toMatchObject({ totalDays: 8, weeks: 1, weekDays: 1, days: 8, businessDays: 6 });
    expect(difference(d('2024-01-01'), d('2024-12-31'), true)).toMatchObject({ years: 1, months: 0, days: 0, totalDays: 366 });
    // Sat → Mon
    expect(difference(d('2024-12-07'), d('2024-12-09')).businessDays).toBe(0);
  });
});

describe('addTo', () => {
  it('adds days and weeks across years and leap days', () => {
    expect(toIso(addTo(d('2024-02-28'), 1, 'days') as Ymd)).toBe('2024-02-29');
    expect(toIso(addTo(d('2024-12-30'), 2, 'weeks') as Ymd)).toBe('2025-01-13');
    expect(toIso(addTo(d('2024-03-01'), -1, 'days') as Ymd)).toBe('2024-02-29');
  });
  it('adds months and years, clamping to the month end', () => {
    expect(toIso(addTo(d('2024-01-31'), 1, 'months') as Ymd)).toBe('2024-02-29');
    expect(toIso(addTo(d('2024-02-29'), 1, 'years') as Ymd)).toBe('2025-02-28');
    expect(toIso(addTo(d('2024-03-31'), -1, 'months') as Ymd)).toBe('2024-02-29');
    expect(toIso(addTo(d('2024-11-15'), 3, 'months') as Ymd)).toBe('2025-02-15');
  });
  it('refuses dates outside years 1–9999', () => {
    expect(addTo(d('9999-12-31'), 1, 'days')).toBeNull();
  });
});

describe('parse and format', () => {
  it('rejects impossible dates and formats in any language', () => {
    expect(parseIso('2023-02-29')).toBeNull();
    expect(parseIso('0099-01-01')).toEqual({ y: 99, m: 1, d: 1 });
    expect(longDate(d('2024-12-04'), 'en')).toBe('Wednesday, December 4, 2024');
    expect(toIso(d('0099-01-01'))).toBe('0099-01-01');
  });
});
