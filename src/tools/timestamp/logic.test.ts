import { describe, expect, it } from 'vitest';
import { isoIn, listZones, modernZone, offsetAt, relative } from '../../lib/time';
import { parseInput } from './logic';

describe('parseInput', () => {
  it('guesses the unit from the size of the number', () => {
    expect(parseInput('1733326200', 'auto')).toEqual({ ok: true, ms: 1733326200000, unit: 's' });
    expect(parseInput('1733326200123', 'auto')).toEqual({ ok: true, ms: 1733326200123, unit: 'ms' });
    expect(parseInput('1733326200123456', 'auto')).toMatchObject({ ok: true, unit: 'us' });
    expect(parseInput('1733326200123456789', 'auto')).toMatchObject({ ok: true, unit: 'ns' });
    expect(parseInput('-86400', 'auto')).toEqual({ ok: true, ms: -86400000, unit: 's' });
    expect(parseInput('1733326200', 'ms')).toEqual({ ok: true, ms: 1733326200, unit: 'ms' });
  });
  it('reads dates', () => {
    expect(parseInput('2024-12-04T15:30:00Z', 'auto')).toEqual({ ok: true, ms: Date.UTC(2024, 11, 4, 15, 30), unit: 'date' });
    expect(parseInput('2024-12-04T21:00:00+05:30', 'auto')).toMatchObject({ ms: Date.UTC(2024, 11, 4, 15, 30) });
    expect(parseInput('2024-12-04', 'auto')).toMatchObject({ ms: Date.UTC(2024, 11, 4) });
    expect(parseInput('2024-12-04 10:00:00.5-0500', 'auto')).toMatchObject({ ms: Date.UTC(2024, 11, 4, 15, 0, 0, 500) });
    expect(parseInput('2024-12-04T15:30', 'auto')).toMatchObject({ ms: new Date(2024, 11, 4, 15, 30).getTime() });
    expect(parseInput('2024-02-29T00:00:00Z', 'auto')).toMatchObject({ ok: true });
    expect(parseInput('0099-01-01T00:00:00Z', 'auto')).toMatchObject({ ms: new Date(0).setUTCFullYear(99, 0, 1) }); // not 1999
    expect(parseInput('Wed, 04 Dec 2024 15:30:00 GMT', 'auto')).toMatchObject({ ms: Date.UTC(2024, 11, 4, 15, 30) });
    expect(parseInput('4 Dec 2024 21:00 +0530', 'auto')).toMatchObject({ ms: Date.UTC(2024, 11, 4, 15, 30) });
  });
  it('rejects dates the calendar does not have, and loose text', () => {
    for (const bad of ['2024-02-30', '2023-02-29', '2024-13-01', '2024-12-04T24:00:00Z', '2024-12-04T10:60Z', 'foo 12', 'Dec 2024', '12/04/2024', 'Thu, 04 Dec 2024 15:30:00 GMT', '2024-12-04T10:00+25:00'])
      expect(parseInput(bad, 'auto'), bad).toEqual({ ok: false, error: 'invalid' });
  });
  it('rejects nonsense and out-of-range values', () => {
    expect(parseInput('', 'auto')).toEqual({ ok: false, error: 'empty' });
    expect(parseInput('soon', 'auto')).toEqual({ ok: false, error: 'invalid' });
    expect(parseInput('99999999999999999', 's')).toEqual({ ok: false, error: 'range' });
  });
});

describe('formatting', () => {
  const ms = Date.UTC(2024, 11, 4, 15, 30, 0, 250);
  it('ISO in any time zone, with half-hour offsets and DST', () => {
    expect(isoIn(ms, 'UTC')).toBe('2024-12-04T15:30:00.250Z');
    expect(isoIn(ms, 'Asia/Kolkata')).toBe('2024-12-04T21:00:00.250+05:30');
    expect(isoIn(ms, 'America/New_York')).toBe('2024-12-04T10:30:00.250-05:00');
    expect(offsetAt(Date.UTC(2024, 6, 1), 'America/New_York')).toBe('-04:00');
    expect(isoIn(0, 'Asia/Kathmandu')).toBe('1970-01-01T05:30:00.000+05:30');
  });
  it('relative time in the page language', () => {
    expect(relative(ms - 3 * 86400000, ms, 'en')).toBe('3 days ago');
    expect(relative(ms + 2 * 3600000, ms, 'en')).toBe('in 2 hours');
    expect(relative(ms, ms, 'en')).toBe('now');
    expect(relative(ms - 86400000, ms, 'es')).toBe('ayer');
  });
});

describe('zones', () => {
  it('uses modern names and works with them', () => {
    expect(modernZone('Asia/Calcutta')).toBe('Asia/Kolkata');
    const zones = listZones();
    expect(zones[0]).toBe('UTC');
    expect(zones).toContain('Asia/Kolkata');
    expect(zones).not.toContain('Asia/Calcutta');
    for (const z of zones) expect(() => isoIn(0, z)).not.toThrow();
  });
});
