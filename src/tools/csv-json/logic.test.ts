import { describe, expect, it } from 'vitest';
import { columnNames } from '../../lib/csv';
import { convert, detect, flatten, typed } from './logic';
import type { Options, Result } from './options';

const base: Options = { direction: 'auto', delimiter: 'auto', header: true, types: true, nested: false, safe: false };
const ok = (r: Result) => {
  if (r.ok !== true) throw new Error(JSON.stringify(r));
  return r;
};
const json = (r: Result) => JSON.parse(ok(r).output) as unknown;

describe('typed', () => {
  it('only converts unmistakable numbers and booleans', () => {
    expect(['12', '-3.5', '1e3', '0', 'true', 'false'].map(typed)).toEqual([12, -3.5, 1000, 0, true, false]);
    expect(['007', '1,5', '+1', '', ' 1', 'NaN', 'Infinity', 'TRUE', '9007199254740993', '0x10'].map(typed)).toEqual(['007', '1,5', '+1', '', ' 1', 'NaN', 'Infinity', 'TRUE', '9007199254740993', '0x10']);
  });
  it('names columns uniquely', () => {
    expect(columnNames(['', 'a', 'a', ' b '])).toEqual(['column_1', 'a', 'a_2', 'b']);
    expect(columnNames(['a', 'a', 'a_2'])).toEqual(['a', 'a_3', 'a_2']);
    expect(new Set(columnNames(['x', 'x_2', 'x', 'x', 'x_3'])).size).toBe(5);
  });
  it('keeps decimals JSON would round as text', () => {
    expect(['0.1000000000000000055', '1e-400', '123456789.123456789'].map(typed)).toEqual(['0.1000000000000000055', '1e-400', '123456789.123456789']);
    expect(['1.50', '0.25', '-0.001', '2.5e-3', '100'].map(typed)).toEqual([1.5, 0.25, -0.001, 0.0025, 100]);
  });
});

describe('CSV → JSON', () => {
  it('never writes to Object.prototype through dotted headers', () => {
    const r = json(convert('__proto__.polluted,constructor.prototype.x,a.b\n1,2,3', { ...base, nested: true }));
    expect(({} as Record<string, unknown>).polluted).toBeUndefined();
    expect(({} as Record<string, unknown>).x).toBeUndefined();
    expect(r).toEqual([{ '__proto__.polluted': 1, 'constructor.prototype.x': 2, a: { b: 3 } }]);
  });
  it('objects from a header row, quoted fields, non-Latin text', () => {
    const csv = 'name,city,zip,active\n"Lee, Ana",Madrid,08001,true\nराम,"नई ""दिल्ली""",110001,false\n';
    expect(json(convert(csv, base))).toEqual([
      { name: 'Lee, Ana', city: 'Madrid', zip: '08001', active: true },
      { name: 'राम', city: 'नई "दिल्ली"', zip: 110001, active: false },
    ]);
  });
  it('detects semicolons and tabs; text only when types are off', () => {
    const r = ok(convert('a;b\n1;2', base));
    expect(r.delimiter).toBe(';');
    expect(JSON.parse(r.output)).toEqual([{ a: 1, b: 2 }]);
    expect(json(convert('a\tb\n1\t2', { ...base, types: false }))).toEqual([{ a: '1', b: '2' }]);
  });
  it('arrays without a header', () => {
    expect(json(convert('1,2\n3', { ...base, header: false }))).toEqual([[1, 2], [3]]);
  });
  it('nests dotted columns and builds arrays from index keys', () => {
    const csv = 'id,address.city,address.zip,tags.0,tags.1\n1,Pune,411001,a,b';
    expect(json(convert(csv, { ...base, nested: true }))).toEqual([{ id: 1, address: { city: 'Pune', zip: 411001 }, tags: ['a', 'b'] }]);
  });
  it('warns about ragged rows and fills missing cells with null', () => {
    const r = ok(convert('a,b\n1\n2,3,4', base));
    expect(r.warnings).toEqual([
      { code: 'fieldCount', row: 2, expected: 2, found: 1 },
      { code: 'fieldCount', row: 3, expected: 2, found: 3 },
    ]);
    expect(JSON.parse(r.output)).toEqual([{ a: 1, b: null }, { a: 2, b: 3, column_3: 4 }]);
  });
  it('warns about an unclosed quote instead of failing', () => {
    const r = ok(convert('a,b\n1,"oops\n2,3', base));
    expect(r.warnings).toContainEqual({ code: 'quotes', row: 2 });
  });
  it('handles 100,000 rows', () => {
    const csv = 'id,name\n' + Array.from({ length: 100_000 }, (_, i) => `${i},n${i}`).join('\n');
    const r = ok(convert(csv, base));
    expect(r.rows).toBe(100_000);
    expect(ok(convert(r.output, base)).rows).toBe(100_000);
  });
  it('empty input', () => {
    expect(convert('  \n', base)).toEqual({ ok: 'empty' });
    expect(convert('\n\n', { ...base, direction: 'toJson' })).toEqual({ ok: 'empty' });
  });
});

describe('JSON → CSV', () => {
  it('flattens nested objects, unions columns, quotes as needed', () => {
    const input = JSON.stringify([
      { name: 'Ana, L', address: { city: 'Madrid' }, tags: ['x', 'y'] },
      { name: '王', extra: null, empty: [] },
    ]);
    expect(ok(convert(input, base)).output).toBe('name,address.city,tags.0,tags.1,extra,empty\n"Ana, L",Madrid,x,y,,\n王,,,,,[]\n');
  });
  it('round-trips with nesting on', () => {
    const data = [{ id: 1, address: { city: 'Pune' }, tags: ['a', 'b'] }];
    const csv = ok(convert(JSON.stringify(data), base)).output;
    expect(json(convert(csv, { ...base, nested: true }))).toEqual(data);
  });
  it('arrays of arrays, a single object, and primitives', () => {
    expect(ok(convert('[[1,"a"],[2,null]]', base)).output).toBe('1,a\n2,\n');
    expect(ok(convert('{"a":1}', base)).output).toBe('a\n1\n');
    expect(ok(convert('[1,"two"]', { ...base, direction: 'toCsv' })).output).toBe('value\n1\ntwo\n');
  });
  it('can guard against spreadsheet formulas', () => {
    expect(ok(convert('[{"f":"=SUM(A1)"}]', { ...base, safe: true })).output).toBe('f\n"\'=SUM(A1)"\n');
    expect(ok(convert('[{"f":"=SUM(A1)"}]', base)).output).toBe('f\n=SUM(A1)\n');
  });
  it('positions JSON errors', () => {
    expect(convert('[{"a":1,}]', { ...base, direction: 'toCsv' })).toEqual({ ok: false, from: 'json', code: 'syntax', line: 1, column: 9 });
    expect(convert('['.repeat(5000) + ']'.repeat(5000), { ...base, direction: 'toCsv' })).toEqual({ ok: false, from: 'json', code: 'syntax', line: 1, column: 501 });
  });
  it('detects direction', () => {
    expect(detect(' [1] ')).toBe('json');
    expect(detect('{bad')).toBe('csv');
    expect(flatten({ a: { b: [1, { c: 2 }] } })).toEqual({ 'a.b.0': '1', 'a.b.1.c': '2' });
  });
});
