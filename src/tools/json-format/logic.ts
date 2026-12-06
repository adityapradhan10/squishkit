/**
 * JSON format / minify / sort keys without changing any value. Numbers and strings are copied from
 * the input text exactly (no JSON.parse round trip), so 12345678901234567890 and 0.10 survive.
 */
import { tooDeepAt } from '../../lib/json-depth';
import { parseTree, printParseErrorCode, type Node, type ParseError } from 'jsonc-parser';

export type Indent = '2' | '4' | 'tab';
export interface FormatOptions {
  mode: 'pretty' | 'minify';
  indent: Indent;
  sortKeys: boolean;
}

export const ERROR_CODES = [
  'InvalidSymbol',
  'InvalidNumberFormat',
  'PropertyNameExpected',
  'ValueExpected',
  'ColonExpected',
  'CommaExpected',
  'CloseBraceExpected',
  'CloseBracketExpected',
  'EndOfFileExpected',
  'InvalidCommentToken',
  'UnexpectedEndOfComment',
  'UnexpectedEndOfString',
  'UnexpectedEndOfNumber',
  'InvalidUnicode',
  'InvalidEscapeCharacter',
  'InvalidCharacter',
  'TooDeep',
] as const;
export type ErrorCode = (typeof ERROR_CODES)[number];

export type FormatResult =
  | { ok: true; output: string; stats: { keys: number; depth: number } }
  | { ok: false; error: { code: ErrorCode; line: number; column: number; offset: number } }
  | { ok: 'empty' };

/** 1-based line and column (in UTF-16 code units, like editors) for an offset. */
export function lineColumn(text: string, offset: number) {
  let line = 1;
  let last = -1;
  for (let i = 0; i < offset && i < text.length; i++) {
    if (text.charCodeAt(i) === 10) {
      line++;
      last = i;
    }
  }
  return { line, column: offset - last };
}

const codeName = (code: ParseError['error']): ErrorCode => {
  const name = printParseErrorCode(code);
  return (ERROR_CODES as readonly string[]).includes(name) ? (name as ErrorCode) : 'InvalidSymbol';
};

export function formatJson(text: string, opts: FormatOptions): FormatResult {
  if (text.trim() === '') return { ok: 'empty' };
  const errors: ParseError[] = [];
  const src = text.charCodeAt(0) === 0xfeff ? text.slice(1) : text;
  const deep = tooDeepAt(src);
  if (deep >= 0) return { ok: false, error: { code: 'TooDeep', offset: deep, ...lineColumn(src, deep) } };
  const tree = parseTree(src, errors, { disallowComments: true, allowTrailingComma: false, allowEmptyContent: false });
  const first = errors[0];
  if (first || !tree) {
    const offset = first?.offset ?? 0;
    return { ok: false, error: { code: first ? codeName(first.error) : 'ValueExpected', offset, ...lineColumn(src, offset) } };
  }
  const unit = opts.indent === 'tab' ? '\t' : ' '.repeat(Number(opts.indent));
  const pretty = opts.mode === 'pretty';
  let keys = 0;
  let maxDepth = 0;

  const raw = (n: Node) => src.slice(n.offset, n.offset + n.length);
  const print = (n: Node, depth: number): string => {
    maxDepth = Math.max(maxDepth, depth);
    const pad = pretty ? '\n' + unit.repeat(depth + 1) : '';
    const close = pretty ? '\n' + unit.repeat(depth) : '';
    if (n.type === 'object') {
      let props = n.children ?? [];
      keys += props.length;
      if (!props.length) return '{}';
      if (opts.sortKeys) props = [...props].sort((a, b) => compareKeys(a.children?.[0]?.value, b.children?.[0]?.value));
      const parts = props.map((p) => {
        const [k, v] = p.children ?? [];
        return `${pad}${k ? raw(k) : '""'}${pretty ? ': ' : ':'}${v ? print(v, depth + 1) : 'null'}`;
      });
      return `{${parts.join(',')}${close}}`;
    }
    if (n.type === 'array') {
      const items = n.children ?? [];
      if (!items.length) return '[]';
      return `[${items.map((c) => pad + print(c, depth + 1)).join(',')}${close}]`;
    }
    return raw(n);
  };
  const output = print(tree, 0) + (pretty ? '\n' : '');
  return { ok: true, output, stats: { keys, depth: maxDepth } };
}

/** Code-point order, like most "sort keys" tools; stable for equal keys. */
function compareKeys(a: unknown, b: unknown) {
  const x = String(a);
  const y = String(b);
  return x < y ? -1 : x > y ? 1 : 0;
}
