/**
 * Compare two texts by line (with word highlights inside changed lines), by word or by character.
 * Long unchanged stretches are folded. Uses jsdiff (`diff`, BSD-3-Clause) with a time limit so a
 * pathological input can't freeze the tab.
 */
import { createTwoFilesPatch, diffArrays, diffLines, diffWords } from 'diff';
import { pushAll } from '../../lib/array';

export type Mode = 'lines' | 'words' | 'chars';
export interface Options {
  mode: Mode;
  ignoreWhitespace: boolean;
  ignoreCase: boolean;
  /** BCP 47 tag; words and characters are split with Intl.Segmenter for this language. */
  locale?: string;
}

export interface Seg {
  readonly text: string;
  readonly kind: 'same' | 'add' | 'del';
}
export type Row = { readonly sign: '+' | '-' | ' '; readonly segs: Seg[] } | { readonly fold: number };

export type DiffResult =
  | { kind: 'rows'; rows: Row[]; added: number; removed: number; identical: boolean }
  | { kind: 'inline'; segs: Seg[]; added: number; removed: number; identical: boolean }
  | { kind: 'timeout' };

const TIMEOUT_MS = 4000;
const CONTEXT = 3;

const splitLines = (v: string) => v.replace(/\n$/, '').split('\n');

const wordSegmenter = (locale?: string) => new Intl.Segmenter(locale, { granularity: 'word' });
const graphemes = (s: string, locale?: string) => Array.from(new Intl.Segmenter(locale, { granularity: 'grapheme' }).segment(s), (g) => g.segment);

function wordSegs(a: string, b: string, ignoreCase: boolean, locale?: string): { del: Seg[]; add: Seg[] } {
  const parts = diffWords(a, b, { ignoreCase, intlSegmenter: wordSegmenter(locale) });
  return {
    del: parts.filter((p) => !p.added).map((p) => ({ text: p.value, kind: p.removed ? 'del' : 'same' })),
    add: parts.filter((p) => !p.removed).map((p) => ({ text: p.value, kind: p.added ? 'add' : 'same' })),
  };
}

function foldUnchanged(rows: Row[]): Row[] {
  const out: Row[] = [];
  let i = 0;
  while (i < rows.length) {
    const r = rows[i]!;
    if (!('sign' in r) || r.sign !== ' ') {
      out.push(r);
      i++;
      continue;
    }
    let j = i;
    while (j < rows.length && 'sign' in rows[j]! && (rows[j] as { sign: string }).sign === ' ') j++;
    const run = rows.slice(i, j);
    const keepHead = i === 0 ? 0 : CONTEXT;
    const keepTail = j === rows.length ? 0 : CONTEXT;
    if (run.length > keepHead + keepTail + 1) {
      pushAll(out, run.slice(0, keepHead));
      out.push({ fold: run.length - keepHead - keepTail });
      pushAll(out, run.slice(run.length - keepTail));
    } else pushAll(out, run);
    i = j;
  }
  return out;
}

export function diffTexts(a: string, b: string, opts: Options): DiffResult {
  if (opts.mode === 'lines') {
    const norm = (s: string) => (opts.ignoreCase ? s.toLowerCase() : s);
    // jsdiff's line diff has no ignoreCase; compare lowercased copies but display the originals.
    const changes = diffLines(norm(a), norm(b), { ignoreWhitespace: opts.ignoreWhitespace, stripTrailingCr: true, ignoreNewlineAtEof: true, timeout: TIMEOUT_MS });
    if (!changes) return { kind: 'timeout' };
    const aLines = splitLines(a.replace(/\r\n?/g, '\n'));
    const bLines = splitLines(b.replace(/\r\n?/g, '\n'));
    let ai = 0;
    let bi = 0;
    let added = 0;
    let removed = 0;
    const rows: Row[] = [];
    for (let k = 0; k < changes.length; k++) {
      const c = changes[k]!;
      const n = c.count;
      if (c.removed) {
        const next = changes[k + 1];
        const del = aLines.slice(ai, ai + n);
        if (next?.added) {
          // A replaced block: pair lines up and highlight the words that changed inside each pair.
          const m = next.count;
          const add = bLines.slice(bi, bi + m);
          const paired = Math.min(n, m, 200);
          const pairs = del.slice(0, paired).map((d, x) => wordSegs(d, add[x] ?? '', opts.ignoreCase, opts.locale));
          for (const p of pairs) rows.push({ sign: '-', segs: p.del });
          for (const line of del.slice(paired)) rows.push({ sign: '-', segs: [{ text: line, kind: 'del' }] });
          for (const p of pairs) rows.push({ sign: '+', segs: p.add });
          for (const line of add.slice(paired)) rows.push({ sign: '+', segs: [{ text: line, kind: 'add' }] });
          ai += n;
          bi += m;
          removed += n;
          added += m;
          k++;
          continue;
        }
        for (const line of del) rows.push({ sign: '-', segs: [{ text: line, kind: 'del' }] });
        ai += n;
        removed += n;
      } else if (c.added) {
        for (const line of bLines.slice(bi, bi + n)) rows.push({ sign: '+', segs: [{ text: line, kind: 'add' }] });
        bi += n;
        added += n;
      } else {
        for (const line of bLines.slice(bi, bi + n)) rows.push({ sign: ' ', segs: [{ text: line, kind: 'same' }] });
        ai += n;
        bi += n;
      }
    }
    return { kind: 'rows', rows: foldUnchanged(rows), added, removed, identical: added === 0 && removed === 0 };
  }

  let parts: { value: string; added: boolean; removed: boolean }[] | undefined;
  if (opts.mode === 'words') {
    parts = diffWords(a, b, { ignoreCase: opts.ignoreCase, intlSegmenter: wordSegmenter(opts.locale), timeout: TIMEOUT_MS });
  } else {
    const fold = (x: string) => (opts.ignoreCase ? x.toLowerCase() : x);
    const arr = diffArrays(graphemes(a, opts.locale), graphemes(b, opts.locale), { comparator: (x, y) => fold(x) === fold(y), timeout: TIMEOUT_MS });
    parts = arr?.map((p) => ({ value: p.value.join(''), added: p.added, removed: p.removed }));
  }
  if (!parts) return { kind: 'timeout' };
  const seg = wordSegmenter(opts.locale);
  const count = (v: string) =>
    opts.mode === 'words' ? Array.from(seg.segment(v)).filter((w) => w.isWordLike).length : graphemes(v, opts.locale).length;
  let added = 0;
  let removed = 0;
  const segs: Seg[] = parts.map((p) => {
    if (p.added) added += count(p.value);
    if (p.removed) removed += count(p.value);
    return { text: p.value, kind: p.added ? 'add' : p.removed ? 'del' : 'same' };
  });
  return { kind: 'inline', segs, added, removed, identical: added === 0 && removed === 0 };
}

/** A standard unified patch (for download). */
export function unifiedPatch(a: string, b: string, names: [string, string]) {
  return createTwoFilesPatch(names[0], names[1], a, b, '', '', { context: CONTEXT });
}
