/**
 * YAML validate + format with yaml (ISC). Works on the document model, so comments, blank lines,
 * anchors, tags and several documents are kept; the formatter re-indents and optionally sorts,
 * expands flow collections and drops needless quotes. Runs in the worker.
 */
import { isAlias, isCollection, isMap, isScalar, Lexer, LineCounter, parseAllDocuments, Scalar, visit } from 'yaml';
import { errorCodes, type ErrorCode, type Options, type Result, type Warning } from './options';

const MAX_WARNINGS = 20;

/** Plain words a YAML 1.1 reader (PyYAML, older tools) turns into booleans or null. */
const YAML11_BOOL = /^(y|Y|yes|Yes|YES|n|N|no|No|NO|on|On|ON|off|Off|OFF)$/;
/** Strings that YAML 1.1 could read as something else: booleans, sexagesimal, 1_000, 0777, 0b1. */
function risky11(s: string): boolean {
  return YAML11_BOOL.test(s) || /^[-+]?[\d_][\d_:.]*$/.test(s) || /^[-+]?0[bxo]/i.test(s) || /^(~|null|Null|NULL|true|True|TRUE|false|False|FALSE)$/.test(s) || /^[-+]?\.?(inf|Inf|INF|nan|NaN|NAN)$/.test(s) || /^\d{4}-\d\d?-\d\d?/.test(s);
}

/** The text of every comment, in order (from yaml's own lexer, so # inside strings isn't counted). */
export function comments(text: string): string[] {
  const out: string[] = [];
  for (const token of new Lexer().lex(text)) if (token.startsWith('#')) out.push(token.trimEnd());
  return out;
}

export function format(text: string, o: Options): Result {
  if (!text.trim()) return { ok: 'empty' };
  const src = text.charCodeAt(0) === 0xfeff ? text.slice(1) : text;
  const lineCounter = new LineCounter();
  const docs = parseAllDocuments(src, { version: '1.2', uniqueKeys: false, lineCounter });
  const list = Array.isArray(docs) ? docs : [];
  const errors = list.flatMap((d) => d.errors);
  if (errors.length) {
    const e = errors[0]!;
    const code = (errorCodes as readonly string[]).includes(e.code) ? (e.code as ErrorCode) : 'SYNTAX';
    const pos = e.linePos?.[0];
    return { ok: false, code, line: pos?.line ?? 1, column: pos?.col ?? 1, count: errors.length };
  }
  if (!list.length) {
    // Only comments (or nothing): there is no document, so keep the comments as they are.
    const only = comments(src);
    return only.length ? { ok: true, output: `${only.join('\n')}\n`, documents: 0, unchanged: `${only.join('\n')}\n` === src, warnings: [] } : { ok: 'empty' };
  }
  // yaml's own duplicate-key check compares every pair of keys (slow for big maps); a Set per map
  // does the same for plain keys. Aliases that point nowhere are found here too.
  for (const doc of list) {
    let bad: { code: ErrorCode; offset: number } | null = null;
    visit(doc, {
      Map(_, node) {
        if (bad || !isMap(node)) return;
        const seen = new Set<unknown>();
        for (const { key } of node.items) {
          const k = isScalar(key) ? key.value : key;
          if (seen.has(k)) {
            bad = { code: 'DUPLICATE_KEY', offset: isScalar(key) ? (key.range?.[0] ?? 0) : 0 };
            return visit.BREAK;
          }
          seen.add(k);
        }
        return undefined;
      },
      Alias(_, node) {
        if (!bad && isAlias(node) && !node.resolve(doc)) {
          bad = { code: 'BAD_ALIAS', offset: node.range?.[0] ?? 0 };
          return visit.BREAK;
        }
        return undefined;
      },
    });
    if (bad) {
      const { code, offset } = bad as { code: ErrorCode; offset: number };
      const pos = lineCounter.linePos(offset);
      return { ok: false, code, line: pos.line, column: pos.col, count: 1 };
    }
  }

  const warnings: Warning[] = [];
  for (const doc of list) {
    visit(doc, {
      Scalar(_, node) {
        if (!isScalar(node) || typeof node.value !== 'string') return;
        const plain = node.type === Scalar.PLAIN || node.type === undefined;
        if (plain && YAML11_BOOL.test(node.value) && warnings.length < MAX_WARNINGS) {
          warnings.push({ code: 'yaml11', line: lineCounter.linePos(node.range?.[0] ?? 0).line, value: node.value });
        }
        if (o.unquote && (node.type === Scalar.QUOTE_DOUBLE || node.type === Scalar.QUOTE_SINGLE) && !risky11(node.value)) delete node.type;
      },
      Collection(_, node) {
        if (o.block && isCollection(node) && node.items.length) node.flow = false;
      },
    });
    if (o.sortKeys)
      visit(doc, {
        Map(_, node) {
          if (!isMap(node) || node.items.length < 2) return;
          // A comment above the first key belongs to the map (often the file's header), not the key.
          const first = node.items[0]!.key;
          if (isScalar(first) && first.commentBefore) {
            node.commentBefore = node.commentBefore ? `${node.commentBefore}\n${first.commentBefore}` : first.commentBefore;
            first.commentBefore = null;
          }
          const name = (k: unknown) => String(isScalar(k) ? k.value : k);
          node.items.sort((a, b) => name(a.key).localeCompare(name(b.key), 'en'));
          const top = node.items[0]!.key;
          if (isScalar(top)) top.spaceBefore = false;
        },
      });
  }
  const opts = { indent: o.indent, indentSeq: o.indentSeq, lineWidth: Number(o.lineWidth), minContentWidth: 0, flowCollectionPadding: false };
  const output = list.map((d, i) => {
    // Every document after the first needs its --- marker.
    if (i > 0) d.directives!.docStart = true;
    return d.toString(opts);
  }).join('');
  const before = comments(src);
  const after = new Set(comments(output));
  if (before.some((c) => !after.has(c))) warnings.push({ code: 'commentsLost' });
  return { ok: true, output, documents: list.length, unchanged: output === src, warnings };
}
