/**
 * Turns pdf.js text items (strings with positions) into plain text. Pure, so it is unit-tested
 * without pdf.js. Items keep the file's content order, which is reading order in almost every
 * PDF; positions decide where lines, spaces and paragraph breaks go.
 */
import { LTR, repairGlyphs, RTL } from '../../lib/pdf/glyphs';
import { maxOf } from '../../lib/array';

export interface Item {
  readonly str: string;
  /** Baseline start, in PDF units. */
  readonly x: number;
  readonly y: number;
  readonly width: number;
  /** Font size (line height estimate). */
  readonly height: number;
  /** pdf.js marks the end of a line it already knows about. */
  readonly hasEOL: boolean;
}

type Dir = 'rtl' | 'ltr' | 'neutral';
const dirOf = (s: string): Dir => (RTL.test(s) ? 'rtl' : LTR.test(s) ? 'ltr' : 'neutral');

/**
 * One visual line (items sorted left to right) in logical reading order. PDFs store right-to-left
 * text in either order, so we work from positions: a simplified Unicode bidi pass where RTL letters
 * get level 1, LTR runs inside an RTL line level 2, neutrals take their neighbours' level, and runs
 * are reversed from the highest level down.
 */
function logicalOrder(visual: readonly Item[]): Item[] {
  const dirs = visual.map((i) => dirOf(i.str));
  let rtlChars = 0;
  let ltrChars = 0;
  for (const [k, it] of visual.entries()) {
    if (dirs[k] === 'rtl') rtlChars += it.str.length;
    else if (dirs[k] === 'ltr') ltrChars += it.str.length;
  }
  if (rtlChars === 0) return [...visual];
  const base = rtlChars > ltrChars ? 1 : 0;
  const strong = (d: Dir) => (d === 'rtl' ? 1 : base === 1 ? 2 : 0);
  const levels = dirs.map((d, k) => {
    if (d !== 'neutral') return strong(d);
    let before: Dir | undefined;
    for (let j = k - 1; j >= 0 && !before; j--) if (dirs[j] !== 'neutral') before = dirs[j];
    let after: Dir | undefined;
    for (let j = k + 1; j < dirs.length && !after; j++) if (dirs[j] !== 'neutral') after = dirs[j];
    return before && before === after ? strong(before) : base;
  });
  const order = visual.map((_, k) => k);
  for (let level = maxOf(levels, (l) => l); level >= 1; level--) {
    let k = 0;
    while (k < order.length) {
      if (levels[order[k]!]! < level) {
        k++;
        continue;
      }
      let j = k;
      while (j < order.length && levels[order[j]!]! >= level) j++;
      order.splice(k, j - k, ...order.slice(k, j).reverse());
      k = j;
    }
  }
  return order.map((k) => visual[k]!);
}

/** Visual distance between two items on one line, whichever side they are on. */
const gapBetween = (a: Item, b: Item) => Math.max(b.x - (a.x + a.width), a.x - (b.x + b.width));

export function pageText(raw: readonly Item[]): string {
  // 1. Repair glyph code points, then split into lines in content order.
  const lines: Item[][] = [];
  let line: Item[] = [];
  let eol = false;
  for (const r of raw) {
    const str = repairGlyphs(r.str);
    if (!str) {
      if (r.hasEOL && line.length) eol = true;
      continue;
    }
    const item = { ...r, str };
    const prev = line.at(-1);
    if (prev && (eol || Math.abs(item.y - prev.y) >= Math.max(item.height, prev.height, 1) * 0.5)) {
      lines.push(line);
      line = [];
    }
    line.push(item);
    eol = item.hasEOL;
  }
  if (line.length) lines.push(line);

  // 2. Each line in reading order with spaces at gaps; blank lines at big vertical gaps.
  let out = '';
  let prevLine: { y: number; h: number } | null = null;
  for (const items of lines) {
    const ordered = logicalOrder([...items].sort((a, b) => a.x - b.x));
    let text = '';
    for (const [k, it] of ordered.entries()) {
      const before = ordered[k - 1];
      if (before && gapBetween(before, it) > Math.max(it.height, 1) * 0.15 && !/\s$/.test(text) && !/^\s/.test(it.str)) text += ' ';
      text += it.str;
    }
    text = text.replace(/\s+$/, '');
    if (!text.trim()) continue;
    const y = items[0]!.y;
    const h = Math.max(maxOf(items, (i) => i.height), 1);
    if (prevLine) out += Math.abs(prevLine.y - y) > Math.max(prevLine.h, h) * 1.8 ? '\n\n' : '\n';
    out += text;
    prevLine = { y, h };
  }
  return out.trim();
}

/**
 * Joins the lines of each paragraph (blank-line separated) into one line, removing end-of-line
 * hyphens between lowercase letters ("exam-\nple" → "example").
 */
export function joinParagraphs(text: string): string {
  return text
    .split(/\n{2,}/)
    .map((p) => p.replace(/(\p{Ll})-\n(?=\p{Ll})/gu, '$1').replace(/\s*\n\s*/g, ' '))
    .join('\n\n');
}

export interface Options {
  readonly paragraphs: boolean;
  readonly pageMarkers: boolean;
}

/** All pages into one text. `marker(n)` labels page n (1-based) when markers are on. */
export function documentText(pages: readonly string[], o: Options, marker: (n: number) => string): string {
  return pages
    .map((p, i) => {
      const body = o.paragraphs ? joinParagraphs(p) : p;
      return o.pageMarkers ? `${marker(i + 1)}\n\n${body}`.trimEnd() : body;
    })
    .filter((p) => p !== '')
    .join('\n\n');
}

/** "report.pdf" → "report.txt". */
export const textName = (name: string) => `${name.replace(/\.pdf$/i, '') || 'document'}.txt`;
