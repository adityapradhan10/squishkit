/**
 * JSON ⇄ YAML with yaml (ISC), YAML 1.2 core schema: "yes", "no" and "on" stay strings (no
 * "Norway problem"), and dates stay strings. Integers too big for a double are kept exactly
 * (BigInt), and JSON numbers keep their written precision (1.0 stays 1.0).
 */
import { tooDeepAt } from '../../lib/json-depth';
import { parse as parseJsonc, type ParseError } from 'jsonc-parser';
import { isCollection, isScalar, parseAllDocuments, parseDocument, visit, type YAMLError } from 'yaml';

export type Direction = 'auto' | 'toYaml' | 'toJson';
export type Indent = 2 | 4;

export const errorCodes = ['BAD_INDENT', 'TAB_AS_INDENT', 'DUPLICATE_KEY', 'MISSING_CHAR', 'UNEXPECTED_TOKEN', 'BAD_DQ_ESCAPE', 'BLOCK_IN_FLOW', 'MULTILINE_IMPLICIT_KEY', 'BAD_ALIAS', 'ALIASES'] as const;
export type ErrorCode = (typeof errorCodes)[number] | 'SYNTAX' | 'NOT_JSON';

export type Converted =
  | { ok: true; output: string; from: 'json' | 'yaml'; documents: number; nonFinite: boolean }
  | { ok: false; from: 'json' | 'yaml'; error: { code: ErrorCode; line: number; column: number } }
  | { ok: 'empty' };

const parseOptions = { intAsBigInt: true, version: '1.2', uniqueKeys: true } as const;

/** JSON if it starts like JSON and parses as JSON; anything else is YAML. */
export function detect(text: string): 'json' | 'yaml' {
  const s = text.trimStart();
  if (!/^[[{]/.test(s)) return 'yaml';
  try {
    JSON.parse(s);
    return 'json';
  } catch {
    return 'yaml';
  }
}

function fail(from: 'json' | 'yaml', e: YAMLError | undefined): Converted {
  const code = (errorCodes as readonly string[]).includes(e?.code ?? '') ? (e!.code as ErrorCode) : 'SYNTAX';
  const pos = e?.linePos?.[0];
  return { ok: false, from, error: { code, line: pos?.line ?? 1, column: pos?.col ?? 1 } };
}

function lineColumn(text: string, offset: number) {
  const before = text.slice(0, offset);
  const line = before.split('\n').length;
  return { line, column: offset - before.lastIndexOf('\n') };
}

export function toYaml(text: string, indent: Indent): Converted {
  // YAML would accept loose JSON (comments, trailing commas, `"b":}`), so check strict JSON first.
  const errors: ParseError[] = [];
  const deep = tooDeepAt(text);
  if (deep >= 0) errors.push({ error: 1 as ParseError['error'], offset: deep, length: 1 }); // reported as a syntax error at that bracket
  else parseJsonc(text, errors, { disallowComments: true, allowTrailingComma: false, allowEmptyContent: false });
  if (errors[0]) return { ok: false, from: 'json', error: { code: 'NOT_JSON', ...lineColumn(text, errors[0].offset) } };
  const doc = parseDocument(text, parseOptions);
  if (doc.errors.length) return fail('json', doc.errors[0]);
  // JSON parses as flow collections with quoted strings; print block style and let the
  // stringifier quote only strings that need it ("true", "123", "a: b"…).
  visit(doc, {
    Collection(_, node) {
      if (isCollection(node) && node.items.length) node.flow = false;
    },
    Scalar(_, node) {
      if (isScalar(node) && typeof node.value === 'string') delete node.type;
    },
  });
  return { ok: true, from: 'json', output: doc.toString({ indent, lineWidth: 0 }), documents: 1, nonFinite: false };
}

export function toJson(text: string, indent: Indent): Converted {
  const docs = parseAllDocuments(text, parseOptions);
  if (!Array.isArray(docs)) return { ok: true, from: 'yaml', output: 'null\n', documents: 0, nonFinite: false };
  for (const d of docs) if (d.errors.length) return fail('yaml', d.errors[0]);
  const flags = { nonFinite: false };
  let values: unknown[];
  try {
    values = docs.map((d) => d.toJS({ maxAliasCount: 100 }));
  } catch {
    // Alias expansion over the limit ("billion laughs").
    return { ok: false, from: 'yaml', error: { code: 'ALIASES', line: 1, column: 1 } };
  }
  const value = values.length === 1 ? values[0] : values;
  return { ok: true, from: 'yaml', output: stringify(value ?? null, indent, flags) + '\n', documents: values.length, nonFinite: flags.nonFinite };
}

export function convert(text: string, direction: Direction, indent: Indent): Converted {
  if (!text.trim()) return { ok: 'empty' };
  const src = text.charCodeAt(0) === 0xfeff ? text.slice(1) : text;
  const to = direction === 'auto' ? (detect(src) === 'json' ? 'toYaml' : 'toJson') : direction;
  return to === 'toYaml' ? toYaml(src, indent) : toJson(src, indent);
}

/** JSON.stringify that writes BigInts as plain digits and NaN/Infinity as null (flagged). */
function stringify(v: unknown, indent: number, flags: { nonFinite: boolean }, depth = 0): string {
  const pad = (d: number) => '\n' + ' '.repeat(indent * d);
  if (v === null || v === undefined) return 'null';
  if (typeof v === 'bigint') return v.toString();
  if (typeof v === 'number') {
    if (Number.isFinite(v)) return JSON.stringify(v);
    flags.nonFinite = true;
    return 'null';
  }
  if (typeof v === 'string' || typeof v === 'boolean') return JSON.stringify(v);
  if (v instanceof Uint8Array) return JSON.stringify(btoa(String.fromCharCode(...v)));
  if (Array.isArray(v)) {
    if (!v.length) return '[]';
    return `[${v.map((x) => pad(depth + 1) + stringify(x, indent, flags, depth + 1)).join(',')}${pad(depth)}]`;
  }
  const entries = Object.entries(v as Record<string, unknown>);
  if (!entries.length) return '{}';
  return `{${entries.map(([k, x]) => `${pad(depth + 1)}${JSON.stringify(k)}: ${stringify(x, indent, flags, depth + 1)}`).join(',')}${pad(depth)}}`;
}
