/**
 * JSON sample → type definitions (TypeScript, Zod, Go, Rust/serde, Python TypedDict). Our own
 * generator: every value in the sample is merged into one shape, so fields missing from some list
 * items become optional, nulls make a field nullable, and 1 with 1.5 becomes a float.
 */
import { tooDeepAt } from '../../lib/json-depth';
import { parse as parseJsonc, type ParseError } from 'jsonc-parser';
import { maxOf } from '../../lib/array';

export const languages = ['typescript', 'zod', 'go', 'rust', 'python'] as const;
export type Language = (typeof languages)[number];

export const fileNames: Record<Language, string> = { typescript: 'types.ts', zod: 'schema.ts', go: 'types.go', rust: 'types.rs', python: 'types.py' };

// ── Shapes: what the sample contains ──────────────────────────────────────────────────────────

interface Shape {
  null: boolean;
  bool: boolean;
  int: boolean;
  float: boolean;
  string: boolean;
  array: Shape | null;
  object: ObjectShape | null;
}
interface ObjectShape {
  readonly fields: Map<string, { shape: Shape; seen: number }>;
  count: number;
}

const emptyShape = (): Shape => ({ null: false, bool: false, int: false, float: false, string: false, array: null, object: null });
const MAX_DEPTH = 100;

function add(v: unknown, s: Shape, depth: number): Shape {
  if (depth > MAX_DEPTH) return s;
  if (v === null) s.null = true;
  else if (typeof v === 'boolean') s.bool = true;
  else if (typeof v === 'number') {
    if (Number.isSafeInteger(v)) s.int = true;
    else s.float = true;
  } else if (typeof v === 'string') s.string = true;
  else if (Array.isArray(v)) {
    s.array ??= emptyShape();
    for (const item of v) add(item, s.array, depth + 1);
  } else if (typeof v === 'object') {
    s.object ??= { fields: new Map(), count: 0 };
    s.object.count++;
    for (const [k, x] of Object.entries(v as Record<string, unknown>)) {
      let f = s.object.fields.get(k);
      if (!f) s.object.fields.set(k, (f = { shape: emptyShape(), seen: 0 }));
      f.seen++;
      add(x, f.shape, depth + 1);
    }
  }
  return s;
}

// ── Types: what we print ─────────────────────────────────────────────────────────────────────

type Base = { k: 'any' } | { k: 'bool' } | { k: 'int' } | { k: 'float' } | { k: 'string' } | { k: 'array'; of: Ty } | { k: 'ref'; name: string } | { k: 'union'; of: Base[] };
interface Ty {
  readonly base: Base;
  readonly nullable: boolean;
}
export interface Field {
  readonly key: string;
  readonly ty: Ty;
  readonly optional: boolean;
}
export interface Decl {
  readonly name: string;
  readonly fields: readonly Field[];
}
export interface Model {
  /** Object types, each after the ones it uses. */
  readonly decls: readonly Decl[];
  readonly root: Ty;
  /** The top level is a list: the root name describes one item and a "…List" alias is added. */
  readonly list: boolean;
  readonly rootName: string;
}

/** "first-name" → "FirstName", "user_ids" → "UserIds", "पता" → "पता". */
export function pascal(s: string): string {
  const words = s.split(/[^\p{L}\p{M}\p{N}]+/u).filter(Boolean);
  return words.map((w) => w[0]!.toUpperCase() + w.slice(1)).join('');
}

/** Rough English singular for list item names: "categories" → "Category", "users" → "User". */
export function singular(s: string): string {
  if (/ies$/.test(s) && s.length > 4) return `${s.slice(0, -3)}y`;
  if (/(ss|us|is)$/.test(s)) return s;
  if (/(x|ch|sh|ses)es$/.test(s)) return s.slice(0, -2);
  if (/s$/.test(s) && s.length > 2) return s.slice(0, -1);
  return s;
}

function typeName(hint: string, fallback: string): string {
  const p = pascal(hint);
  if (!p) return fallback;
  return /^\p{N}/u.test(p) ? `${fallback}${p}` : p;
}

const tyKey = (t: Ty): string => `${baseKey(t.base)}${t.nullable ? '?' : ''}`;
function baseKey(b: Base): string {
  if (b.k === 'array') return `[${tyKey(b.of)}]`;
  if (b.k === 'ref') return `#${b.name}`;
  if (b.k === 'union') return `(${b.of.map(baseKey).join('|')})`;
  return b.k;
}

export function buildModel(value: unknown, rootName: string): Model {
  const decls: Decl[] = [];
  const bySignature = new Map<string, string>();
  const used = new Set<string>();

  // The root keeps its name even when a nested key would want it, and is never merged away.
  const declare = (o: ObjectShape, hint: string, isRoot: boolean): string => {
    const fields: Field[] = [...o.fields].map(([key, f]) => ({ key, ty: toTy(f.shape, typeName(key, 'Item'), false), optional: f.seen < o.count }));
    const signature = fields.map((f) => `${JSON.stringify(f.key)}${f.optional ? '?' : ''}:${tyKey(f.ty)}`).join(',');
    const existing = bySignature.get(signature);
    if (existing && !isRoot) return existing;
    let name = hint;
    if (!isRoot) for (let i = 2; used.has(name); i++) name = `${hint}${i}`;
    used.add(name);
    bySignature.set(signature, name);
    decls.push({ name, fields });
    return name;
  };

  const toTy = (s: Shape, hint: string, isRoot: boolean): Ty => {
    const bases: Base[] = [];
    if (s.bool) bases.push({ k: 'bool' });
    if (s.float) bases.push({ k: 'float' });
    else if (s.int) bases.push({ k: 'int' });
    if (s.string) bases.push({ k: 'string' });
    if (s.array) bases.push({ k: 'array', of: toTy(s.array, singular(hint), false) });
    if (s.object) bases.push({ k: 'ref', name: declare(s.object, hint, isRoot) });
    const base: Base = bases.length === 0 ? { k: 'any' } : bases.length === 1 ? bases[0]! : { k: 'union', of: bases };
    return { base, nullable: s.null && base.k !== 'any' };
  };

  const name = typeName(rootName, 'Root') || 'Root';
  const shape = add(value, emptyShape(), 0);
  const list = Array.isArray(value) && !!shape.array?.object;
  used.add(name);
  if (list) used.add(`${name}List`);
  const root = list ? toTy(shape.array!, name, true) : toTy(shape, name, true);
  return { decls, root, list, rootName: name };
}

// ── Emitters ─────────────────────────────────────────────────────────────────────────────────

const JS_IDENT = /^[\p{ID_Start}$_][\p{ID_Continue}$‌‍]*$/u;
const jsKey = (k: string) => (JS_IDENT.test(k) ? k : JSON.stringify(k));

function typescript(m: Model): string {
  const t = (ty: Ty): string => {
    const s = base(ty.base);
    return ty.nullable ? `${s} | null` : s;
  };
  const inner = (ty: Ty) => (ty.nullable || ty.base.k === 'union' ? `(${t(ty)})` : t(ty));
  const base = (b: Base): string => {
    switch (b.k) {
      case 'any':
        return 'unknown';
      case 'bool':
        return 'boolean';
      case 'int':
      case 'float':
        return 'number';
      case 'string':
        return 'string';
      case 'array':
        return `${inner(b.of)}[]`;
      case 'ref':
        return b.name;
      case 'union':
        return b.of.map(base).join(' | ');
    }
  };
  const out = m.decls.map((d) => `export interface ${d.name} {\n${d.fields.map((f) => `  ${jsKey(f.key)}${f.optional ? '?' : ''}: ${t(f.ty)};`).join('\n')}\n}`);
  if (m.list) out.push(`export type ${m.rootName}List = ${inner(m.root)}[];`);
  else if (m.root.base.k !== 'ref' || m.root.nullable) out.push(`export type ${m.rootName} = ${t(m.root)};`);
  return out.join('\n\n');
}

function zod(m: Model): string {
  const t = (ty: Ty): string => `${base(ty.base)}${ty.nullable ? '.nullable()' : ''}`;
  const base = (b: Base): string => {
    switch (b.k) {
      case 'any':
        return 'z.unknown()';
      case 'bool':
        return 'z.boolean()';
      case 'int':
        return 'z.number().int()';
      case 'float':
        return 'z.number()';
      case 'string':
        return 'z.string()';
      case 'array':
        return `z.array(${t(b.of)})`;
      case 'ref':
        return `${b.name}Schema`;
      case 'union':
        return `z.union([${b.of.map(base).join(', ')}])`;
    }
  };
  const out = [`import { z } from 'zod';`];
  for (const d of m.decls) {
    out.push(`export const ${d.name}Schema = z.object({\n${d.fields.map((f) => `  ${jsKey(f.key)}: ${t(f.ty)}${f.optional ? '.optional()' : ''},`).join('\n')}\n});\nexport type ${d.name} = z.infer<typeof ${d.name}Schema>;`);
  }
  if (m.list) out.push(`export const ${m.rootName}ListSchema = z.array(${t(m.root)});\nexport type ${m.rootName}List = z.infer<typeof ${m.rootName}ListSchema>;`);
  else if (m.root.base.k !== 'ref' || m.root.nullable) out.push(`export const ${m.rootName}Schema = ${t(m.root)};\nexport type ${m.rootName} = z.infer<typeof ${m.rootName}Schema>;`);
  return out.join('\n\n');
}

/** Splits "firstName", "first_name", "HTTPServer2" into words. */
function words(key: string): string[] {
  return key
    .replace(/(\p{Ll})(\p{Lu})/gu, '$1 $2')
    .replace(/(\p{Lu})(\p{Lu}\p{Ll})/gu, '$1 $2')
    .split(/[^\p{L}\p{M}\p{N}]+/u)
    .filter(Boolean);
}

const GO_INITIALISMS = new Set(['id', 'url', 'uri', 'api', 'http', 'https', 'json', 'xml', 'html', 'uuid', 'ip', 'sql', 'cpu', 'ttl', 'ui', 'utc', 'ascii', 'dns', 'tcp', 'udp', 'tls', 'ssh', 'eof']);

function goField(key: string): string {
  const name = words(key)
    .map((w) => (GO_INITIALISMS.has(w.toLowerCase()) ? w.toUpperCase() : w[0]!.toUpperCase() + w.slice(1)))
    .join('');
  // Exported fields must start with an upper-case letter; digits, "_" and scripts without case don't.
  return /^\p{Lu}/u.test(name) ? name : `X${name}`;
}

function unique(names: string[]): string[] {
  const seen = new Map<string, number>();
  return names.map((n) => {
    const c = (seen.get(n) ?? 0) + 1;
    seen.set(n, c);
    return c === 1 ? n : `${n}${c}`;
  });
}

function go(m: Model): string {
  const t = (ty: Ty, optional = false): string => {
    const s = base(ty.base);
    const pointer = (ty.nullable || optional) && ty.base.k !== 'array' && ty.base.k !== 'any' && ty.base.k !== 'union';
    return pointer ? `*${s}` : s;
  };
  const base = (b: Base): string => {
    switch (b.k) {
      case 'any':
      case 'union':
        return 'any';
      case 'bool':
        return 'bool';
      case 'int':
        return 'int64';
      case 'float':
        return 'float64';
      case 'string':
        return 'string';
      case 'array':
        return `[]${t(b.of)}`;
      case 'ref':
        return b.name;
    }
  };
  const out = m.decls.map((d) => {
    const names = unique(d.fields.map((f) => goField(f.key)));
    // encoding/json tags can't hold a comma, quote or backquote, so those keys get a note instead.
    const rows = d.fields.map((f, i) => [names[i]!, t(f.ty, f.optional), /[,"`\\]|\p{Cc}/u.test(f.key) ? `// JSON key ${JSON.stringify(f.key)} can't be a struct tag` : `\`json:"${f.key}${f.optional ? ',omitempty' : ''}"\``]);
    const w0 = maxOf(rows, (r) => r[0]!.length);
    const w1 = maxOf(rows, (r) => r[1]!.length);
    const lines = rows.map(([n, ty, tag]) => `\t${n!.padEnd(w0)} ${ty!.padEnd(w1)} ${tag}`);
    return `type ${d.name} struct {\n${lines.join('\n')}\n}`;
  });
  if (m.list) out.push(`type ${m.rootName}List []${t(m.root)}`);
  else if (m.root.base.k !== 'ref' || m.root.nullable) out.push(`type ${m.rootName} ${t(m.root)}`);
  return out.join('\n\n');
}

const RUST_KEYWORDS = new Set('as async await break const continue crate dyn else enum extern false fn for if impl in let loop match mod move mut pub ref return self Self static struct super trait true type unsafe use where while abstract become box do final macro override priv typeof unsized virtual yield try gen'.split(' '));
const RUST_NO_RAW = new Set(['self', 'Self', 'super', 'crate']);

function rustField(key: string): string {
  let name = words(key)
    .map((w) => w.toLowerCase())
    .join('_');
  if (!name || /^\p{N}/u.test(name)) name = `field_${name}`;
  if (RUST_NO_RAW.has(name)) return `${name}_`;
  return RUST_KEYWORDS.has(name) ? `r#${name}` : name;
}

function rust(m: Model): string {
  let value = false;
  const t = (ty: Ty, optional = false): string => {
    const s = base(ty.base);
    return (ty.nullable || optional) && s !== 'serde_json::Value' ? `Option<${s}>` : s;
  };
  const base = (b: Base): string => {
    switch (b.k) {
      case 'any':
      case 'union':
        value = true;
        return 'serde_json::Value';
      case 'bool':
        return 'bool';
      case 'int':
        return 'i64';
      case 'float':
        return 'f64';
      case 'string':
        return 'String';
      case 'array':
        return `Vec<${t(b.of)}>`;
      case 'ref':
        return b.name;
    }
  };
  const lit = (s: string) => `"${s.replace(/[\\"]/g, '\\$&').replace(/\n/g, '\\n').replace(/\r/g, '\\r').replace(/\t/g, '\\t')}"`;
  const body = m.decls.map((d) => {
    const names = unique(d.fields.map((f) => rustField(f.key)));
    const lines = d.fields.flatMap((f, i) => {
      const n = names[i]!;
      const attrs: string[] = [];
      if (n.replace(/^r#/, '') !== f.key) attrs.push(`rename = ${lit(f.key)}`);
      // A missing serde_json::Value field reads as null instead of failing.
      if (f.optional && t(f.ty, true) === 'serde_json::Value') attrs.push('default');
      return [...(attrs.length ? [`    #[serde(${attrs.join(', ')})]`] : []), `    pub ${n}: ${t(f.ty, f.optional)},`];
    });
    return `#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]\npub struct ${d.name} {\n${lines.join('\n')}\n}`;
  });
  if (m.list) body.push(`pub type ${m.rootName}List = Vec<${t(m.root)}>;`);
  else if (m.root.base.k !== 'ref' || m.root.nullable) body.push(`pub type ${m.rootName} = ${t(m.root)};`);
  const uses = [m.decls.length ? 'use serde::{Deserialize, Serialize};' : '', value ? '// serde_json::Value needs the serde_json crate.' : ''].filter(Boolean);
  return [...(uses.length ? [uses.join('\n')] : []), ...body].join('\n\n');
}

const PY_KEYWORDS = new Set('False None True and as assert async await break class continue def del elif else except finally for from global if import in is lambda nonlocal not or pass raise return try while with yield'.split(' '));
const PY_IDENT = /^[\p{L}\p{Nl}_][\p{L}\p{Nl}\p{Mn}\p{Mc}\p{Nd}\p{Pc}]*$/u;

function python(m: Model): string {
  const imports = new Set<string>();
  const t = (ty: Ty): string => {
    const s = base(ty.base);
    return ty.nullable ? `${s} | None` : s;
  };
  const base = (b: Base): string => {
    switch (b.k) {
      case 'any':
        imports.add('Any');
        return 'Any';
      case 'bool':
        return 'bool';
      case 'int':
        return 'int';
      case 'float':
        return 'float';
      case 'string':
        return 'str';
      case 'array':
        return `list[${t(b.of)}]`;
      case 'ref':
        return b.name;
      case 'union':
        return b.of.map(base).join(' | ');
    }
  };
  const field = (f: Field) => {
    if (!f.optional) return t(f.ty);
    imports.add('NotRequired');
    return `NotRequired[${t(f.ty)}]`;
  };
  const body = m.decls.map((d) => {
    imports.add('TypedDict');
    const classSyntax = d.fields.every((f) => PY_IDENT.test(f.key) && !PY_KEYWORDS.has(f.key));
    if (classSyntax) return `class ${d.name}(TypedDict):\n${d.fields.length ? d.fields.map((f) => `    ${f.key}: ${field(f)}`).join('\n') : '    pass'}`;
    // Keys that aren't Python names (dashes, spaces, keywords) need the functional form.
    return `${d.name} = TypedDict(\n    ${JSON.stringify(d.name)},\n    {\n${d.fields.map((f) => `        ${JSON.stringify(f.key)}: ${field(f)},`).join('\n')}\n    },\n)`;
  });
  if (m.list) body.push(`${m.rootName}List = list[${t(m.root)}]`);
  else if (m.root.base.k !== 'ref' || m.root.nullable) body.push(`${m.rootName} = ${t(m.root)}`);
  const head = imports.size ? `from typing import ${[...imports].sort().join(', ')}` : '';
  return [head, ...body].filter(Boolean).join('\n\n\n');
}

const emitters: Record<Language, (m: Model) => string> = { typescript, zod, go, rust, python };

export type Result =
  | { readonly ok: 'empty' }
  | { readonly ok: false; readonly line: number; readonly column: number }
  | { readonly ok: true; readonly code: string; readonly types: number; readonly list: boolean };

export function generate(text: string, language: Language, rootName: string): Result {
  if (!text.trim()) return { ok: 'empty' };
  const errors: ParseError[] = [];
  const deep = tooDeepAt(text);
  if (deep >= 0) errors.push({ error: 1 as ParseError['error'], offset: deep, length: 1 }); // reported as a syntax error at that bracket
  const value = deep >= 0 ? null : (parseJsonc(text, errors, { disallowComments: true, allowTrailingComma: false, allowEmptyContent: false }) as unknown);
  if (errors[0]) {
    const before = text.slice(0, errors[0].offset);
    return { ok: false, line: before.split('\n').length, column: errors[0].offset - before.lastIndexOf('\n') };
  }
  const model = buildModel(value, rootName);
  return { ok: true, code: `${emitters[language](model)}\n`, types: model.decls.length, list: model.list };
}
