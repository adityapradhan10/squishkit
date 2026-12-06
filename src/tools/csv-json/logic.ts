/**
 * CSV ⇄ JSON. CSV parsing and writing by papaparse (MIT); typing, nesting and flattening are ours.
 * Runs in the worker, so papaparse never loads on the page.
 */
import { tooDeepAt } from '../../lib/json-depth';
import { parse as parseJsonc, type ParseError } from 'jsonc-parser';
import Papa from 'papaparse';
import { columnNames, parseCsv } from '../../lib/csv';
import type { Options, Result } from './options';
import { maxOf } from '../../lib/array';

/** JSON if it starts like JSON and parses; anything else is CSV. */
export function detect(text: string): 'json' | 'csv' {
  const s = text.trim();
  if (!/^[[{]/.test(s)) return 'csv';
  try {
    JSON.parse(s);
    return 'json';
  } catch {
    return 'csv';
  }
}

const NUMBER = /^-?(0|[1-9]\d*)(\.\d+)?([eE][+-]?\d+)?$/;

/**
 * A cell as JSON: only text that is unmistakably a number or boolean changes. "007", "1,5",
 * "+1" and integers beyond 2^53 stay strings, so zip codes, phone numbers and IDs survive.
 */
export function typed(cell: string): string | number | boolean {
  if (cell === 'true') return true;
  if (cell === 'false') return false;
  if (!NUMBER.test(cell)) return cell;
  const n = Number(cell);
  if (!Number.isFinite(n)) return cell;
  if (/^-?\d+$/.test(cell) && !Number.isSafeInteger(n)) return cell;
  // A decimal JSON can't hold exactly ("0.1000000000000000055", "1e-400") stays text.
  if (significand(cell) !== significand(String(n))) return cell;
  return n;
}

/** The significant digits of a decimal string, without sign, point, exponent or padding zeros. */
function significand(s: string): string {
  return s.replace(/^-/, '').replace(/[eE].*$/, '').replace('.', '').replace(/^0+/, '').replace(/0+$/, '');
}

/** Keys that would reach Object.prototype through a dotted header such as "__proto__.x". */
const UNSAFE_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

function record(): Record<string, Json> {
  return Object.create(null) as Record<string, Json>;
}

type Json = null | boolean | number | string | Json[] | { [k: string]: Json };

/** Sets a dotted path; objects whose keys are exactly 0…n-1 are turned into arrays afterwards. */
function setPath(target: Record<string, Json>, path: string, value: Json) {
  const parts = path.split('.');
  if (parts.some((p) => p === '' || UNSAFE_KEYS.has(p))) {
    target[path] = value;
    return;
  }
  let node: Record<string, Json> = target;
  for (const [i, key] of parts.entries()) {
    if (i === parts.length - 1) {
      node[key] = value;
      return;
    }
    const next = node[key];
    if (next === undefined) node = node[key] = record();
    else if (next !== null && typeof next === 'object' && !Array.isArray(next)) node = next;
    else {
      // "a" and "a.b" both exist: keep the flat name rather than lose a value.
      target[path] = value;
      return;
    }
  }
}

function arraysFromIndexKeys(v: Json): Json {
  if (v === null || typeof v !== 'object') return v;
  if (Array.isArray(v)) return v.map(arraysFromIndexKeys);
  const keys = Object.keys(v);
  const out = record();
  for (const k of keys) out[k] = arraysFromIndexKeys(v[k]!);
  if (keys.length && keys.every((k, i) => k === String(i))) return keys.map((k) => out[k]!);
  return out;
}

export function csvToJson(text: string, o: Options): Result {
  const { rows, delimiter, warnings, width } = parseCsv(text, o.delimiter, o.header);
  if (!rows.length) return { ok: 'empty' };
  const cell = (s: string): Json => (o.types ? typed(s) : s);

  let value: Json[];
  if (o.header) {
    const names = columnNames(rows[0]!);
    value = rows.slice(1).map((r) => {
      const obj = record();
      for (let i = 0; i < Math.max(names.length, r.length); i++) {
        const key = names[i] ?? `column_${i + 1}`;
        const v = i < r.length ? cell(r[i]!) : null;
        if (o.nested) setPath(obj, key, v);
        else obj[key] = v;
      }
      return o.nested ? arraysFromIndexKeys(obj) : obj;
    });
  } else value = rows.map((r) => r.map(cell));
  return {
    ok: true,
    from: 'csv',
    output: `${JSON.stringify(value, null, 2)}\n`,
    rows: value.length,
    columns: width,
    delimiter,
    warnings,
  };
}

/** Flattens nested values to dot paths; empty arrays and objects stay as their JSON text. */
export function flatten(value: unknown, prefix = '', out: Record<string, string> = {}): Record<string, string> {
  if (value !== null && typeof value === 'object') {
    const entries = Array.isArray(value) ? value.map((v, i) => [String(i), v] as const) : Object.entries(value);
    if (!entries.length) {
      if (prefix) out[prefix] = Array.isArray(value) ? '[]' : '{}';
      return out;
    }
    for (const [k, v] of entries) flatten(v, prefix ? `${prefix}.${k}` : k, out);
    return out;
  }
  const key = prefix || 'value';
  out[key] = value === null || value === undefined ? '' : String(value);
  return out;
}

function lineColumn(text: string, offset: number) {
  const before = text.slice(0, offset);
  return { line: before.split('\n').length, column: offset - before.lastIndexOf('\n') };
}

export function jsonToCsv(text: string, o: Options): Result {
  const errors: ParseError[] = [];
  const deep = tooDeepAt(text);
  if (deep >= 0) errors.push({ error: 1 as ParseError['error'], offset: deep, length: 1 }); // reported as a syntax error at that bracket
  const value = deep >= 0 ? null : (parseJsonc(text, errors, { disallowComments: true, allowTrailingComma: false, allowEmptyContent: false }) as unknown);
  if (errors[0]) return { ok: false, from: 'json', code: 'syntax', ...lineColumn(text, errors[0].offset) };
  const items: unknown[] = Array.isArray(value) ? value : [value];
  if (!items.length) return { ok: 'empty' };
  const delimiter = o.delimiter === 'auto' ? ',' : o.delimiter;
  const unparse = (data: unknown) => Papa.unparse(data as string[][], { delimiter, newline: '\n', escapeFormulae: o.safe });

  // An array of arrays is already rows.
  if (items.every((r) => Array.isArray(r))) {
    const rows = (items as unknown[][]).map((r) => r.map((c) => (c !== null && typeof c === 'object' ? JSON.stringify(c) : c === null ? '' : String(c))));
    return { ok: true, from: 'json', output: `${unparse(rows)}\n`, rows: rows.length, columns: maxOf(rows, (r) => r.length), delimiter, warnings: [] };
  }
  const flat = items.map((r) => flatten(r));
  const fields: string[] = [];
  const seen = new Set<string>();
  for (const f of flat)
    for (const k of Object.keys(f))
      if (!seen.has(k)) {
        seen.add(k);
        fields.push(k);
      }
  const data = flat.map((f) => fields.map((k) => f[k] ?? ''));
  const output = Papa.unparse({ fields, data }, { delimiter, newline: '\n', escapeFormulae: o.safe });
  return { ok: true, from: 'json', output: `${output}\n`, rows: data.length, columns: fields.length, delimiter, warnings: [] };
}

export function convert(text: string, o: Options): Result {
  if (!text.trim()) return { ok: 'empty' };
  const from = o.direction === 'auto' ? detect(text) : o.direction === 'toJson' ? 'csv' : 'json';
  return from === 'csv' ? csvToJson(text, o) : jsonToCsv(text, o);
}
