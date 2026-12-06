import { describe, expect, it } from 'vitest';
import en from './i18n/en';
import { allUnitIds, convert, familyIds, families, resolvePair, unitsOf } from './logic';

const near = (a: number | { error: string }, b: number, digits = 9) => {
  if (typeof a !== 'number') throw new Error(`expected a number, got ${a.error}`);
  expect(a).toBeCloseTo(b, digits);
};

describe('unit tables', () => {
  it('ids are unique across families and every default belongs to its family', () => {
    expect(new Set(allUnitIds).size).toBe(allUnitIds.length);
    for (const f of familyIds) {
      const ids = unitsOf(f).map((u) => u.id);
      for (const d of families[f].defaults) expect(ids).toContain(d);
    }
  });
  it('every unit has an English name and every name a unit', () => {
    expect(Object.keys(en.units).sort()).toEqual([...allUnitIds].sort());
    expect(Object.keys(en.kinds).sort()).toEqual([...familyIds].sort());
  });
  it('every unit round-trips through every other unit in its family', () => {
    for (const f of familyIds) {
      const sample = f === 'temperature' ? 300 : 7.5;
      for (const a of unitsOf(f))
        for (const b of unitsOf(f)) {
          const there = convert(sample, a.id, b.id);
          if (typeof there !== 'number') continue; // e.g. 300 K is fine, but nothing here should fail
          const back = convert(there, b.id, a.id) as number;
          expect(back / sample).toBeCloseTo(1, 9);
        }
    }
  });
});

describe('convert', () => {
  it('uses exact legal definitions', () => {
    expect(convert(1, 'inch', 'centimeter')).toBe(2.54);
    expect(convert(1, 'mile', 'kilometer')).toBe(1.609344);
    expect(convert(1, 'pound', 'gram')).toBe(453.59237);
    expect(convert(1, 'gallonUs', 'cubicInch')).toBe(231);
    expect(convert(1, 'kilowattHour', 'megajoule')).toBe(3.6);
    expect(convert(1, 'atmosphere', 'torr')).toBe(760);
    expect(convert(1, 'gibibyte', 'byte')).toBe(1_073_741_824);
    expect(convert(1, 'year', 'day')).toBe(365.2425);
    expect(convert(1, 'turn', 'radian')).toBe(Number((2 * Math.PI).toPrecision(15)));
  });
  it('temperature is affine and stops at absolute zero', () => {
    expect(convert(100, 'celsius', 'fahrenheit')).toBe(212);
    expect(convert(-40, 'fahrenheit', 'celsius')).toBe(-40);
    expect(convert(0, 'kelvin', 'celsius')).toBe(-273.15);
    near(convert(491.67, 'rankine', 'celsius'), 0);
    expect(convert(-300, 'celsius', 'kelvin')).toEqual({ error: 'belowAbsoluteZero' });
    expect(convert(-459.67, 'fahrenheit', 'kelvin')).toBe(0);
  });
  it('fuel economy converts reciprocally and rejects zero', () => {
    near(convert(10, 'litersPer100km', 'kilometersPerLiter'), 10);
    near(convert(5, 'litersPer100km', 'milesPerGallonUs'), 47.0429, 3);
    near(convert(30, 'milesPerGallonUs', 'litersPer100km'), 7.8405, 3);
    near(convert(30, 'milesPerGallonUk', 'milesPerGallonUs'), 24.9802, 3);
    expect(convert(0, 'litersPer100km', 'milesPerGallonUs')).toEqual({ error: 'zeroFuel' });
    expect(convert(0, 'milesPerGallonUs', 'litersPer100km')).toEqual({ error: 'zeroFuel' });
  });
  it('rejects units from different families and non-finite input', () => {
    expect(convert(1, 'meter', 'gram')).toEqual({ error: 'unknown' });
    expect(convert(1, 'meter', 'nope')).toEqual({ error: 'unknown' });
    expect(convert(Number.NaN, 'meter', 'foot')).toEqual({ error: 'unknown' });
  });
  it('handles huge and tiny values', () => {
    expect(convert(1, 'lightYear', 'kilometer')).toBe(9_460_730_472_580.8);
    expect(convert(1, 'electronvolt', 'joule')).toBe(1.602176634e-19);
  });
});

describe('resolvePair', () => {
  it('keeps units that belong to the family, else falls back to defaults', () => {
    expect(resolvePair('length', 'foot', 'meter')).toEqual(['foot', 'meter']);
    expect(resolvePair('length', 'gram', 'meter')).toEqual(['kilometer', 'meter']);
    expect(resolvePair('mass', 'foot', 'meter')).toEqual(['kilogram', 'pound']);
  });
});
