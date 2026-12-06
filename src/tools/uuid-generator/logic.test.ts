import { describe, expect, it } from 'vitest';
import { createUlid, createUuid7, cryptoSource, generateIds, timestampOf, uuid4, type Source } from './logic';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

function fixed(ms: number, byte = 0xab): Source {
  return { now: () => ms, random: (n) => new Uint8Array(n).fill(byte) };
}

describe('uuid4', () => {
  it('sets version 4 and the RFC variant', () => {
    const id = uuid4(cryptoSource);
    expect(id).toMatch(UUID);
    expect(id[14]).toBe('4');
    expect('89ab').toContain(id[19]);
  });
  it('is unique across many draws', () => {
    const set = new Set(generateIds(5000, { kind: 'uuid4', upper: false, hyphens: true }));
    expect(set.size).toBe(5000);
  });
});

describe('uuid7', () => {
  it('encodes the timestamp, version and variant', () => {
    const ms = Date.UTC(2026, 11, 4, 12, 0, 0);
    const id = createUuid7(fixed(ms))();
    expect(id).toMatch(UUID);
    expect(id[14]).toBe('7');
    expect('89ab').toContain(id[19]);
    expect(timestampOf(id)).toBe(ms);
  });
  it('is strictly increasing within the same millisecond', () => {
    const next = createUuid7(fixed(1_700_000_000_000, 0xff));
    const ids = Array.from({ length: 5000 }, next);
    const sorted = [...ids].sort();
    expect(sorted).toEqual(ids);
    expect(new Set(ids).size).toBe(ids.length);
  });
  it('handles the maximum 48-bit timestamp', () => {
    expect(timestampOf(createUuid7(fixed(2 ** 48 - 1))())).toBe(2 ** 48 - 1);
  });
});

describe('ulid', () => {
  it('is 26 Crockford characters with the timestamp first', () => {
    const ms = 1_469_918_176_385; // example from the ULID spec
    const id = createUlid(fixed(ms))();
    expect(id).toMatch(/^[0-9A-HJKMNP-TV-Z]{26}$/);
    expect(id.slice(0, 10)).toBe('01ARYZ6S41');
    expect(timestampOf(id)).toBe(ms);
  });
  it('increments monotonically within the same millisecond', () => {
    const next = createUlid(fixed(1_000, 0x1e));
    const a = next();
    const b = next();
    const c = next();
    expect(a < b && b < c).toBe(true);
    expect(b.slice(-1)).not.toBe(a.slice(-1));
  });
  it('moves to the next millisecond when the random part is used up', () => {
    const next = createUlid(fixed(1_000, 0x1f)); // every random digit = 31 ('Z')
    const first = next();
    expect(first.endsWith('ZZZZZZZZZZZZZZZZ')).toBe(true);
    const second = next();
    expect(timestampOf(second)).toBe(1_001);
    expect(second > first).toBe(true);
  });
  it('stays in order when the clock steps back', () => {
    const times = [5_000, 5_000, 4_000, 4_999, 6_000];
    let i = 0;
    const next = createUlid({ now: () => times[i++]!, random: (n) => crypto.getRandomValues(new Uint8Array(n)) });
    const ids = times.map(() => next());
    expect([...ids].sort()).toEqual(ids);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids.map(timestampOf)).toEqual([5_000, 5_000, 5_000, 5_000, 6_000]);
  });
});

describe('formatting options', () => {
  it('drops hyphens and uppercases UUIDs', () => {
    const [id] = generateIds(1, { kind: 'uuid4', upper: true, hyphens: false });
    expect(id).toMatch(/^[0-9A-F]{32}$/);
  });
  it('leaves ULIDs alone', () => {
    const [id] = generateIds(1, { kind: 'ulid', upper: false, hyphens: false });
    expect(id).toMatch(/^[0-9A-HJKMNP-TV-Z]{26}$/);
  });
  it('returns nothing for zero', () => {
    expect(generateIds(0, { kind: 'uuid7', upper: false, hyphens: true })).toEqual([]);
  });
});
