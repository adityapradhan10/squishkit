export type SplitMode = 'extract' | 'each' | 'chunks';

export type PageRangeError = { code: 'syntax' | 'range'; token: string };

/**
 * Parses page ranges typed by a person, e.g. "1-3, 5, 8-" (1-based, inclusive). Accepts commas,
 * semicolons or spaces between parts, any dash, reversed ranges ("5-3") and open ends ("8-",
 * "-3"). Returns 0-based indices in the order written, without duplicates.
 */
export function parsePages(text: string, total: number): { pages: number[]; error: PageRangeError | null } {
  const pages: number[] = [];
  const seen = new Set<number>();
  const add = (i: number) => {
    if (!seen.has(i)) {
      seen.add(i);
      pages.push(i);
    }
  };
  const normalized = text.replace(/[‐-―−–—~]/g, '-').replace(/\s*-\s*/g, '-').trim();
  if (!normalized) return { pages, error: null };
  for (const token of normalized.split(/[\s,;、，]+/).filter(Boolean)) {
    const m = /^(\d*)-(\d*)$/.exec(token) ?? /^(\d+)()$/.exec(token);
    if (!m || (token.includes('-') && !m[1] && !m[2])) return { pages, error: { code: 'syntax', token } };
    const single = !token.includes('-');
    const a = m[1] ? Number(m[1]) : 1;
    const b = single ? a : m[2] ? Number(m[2]) : total;
    if (a < 1 || b < 1 || a > total || b > total) return { pages, error: { code: 'range', token } };
    const step = a <= b ? 1 : -1;
    for (let p = a; p !== b + step; p += step) add(p - 1);
  }
  return { pages, error: null };
}

/** The shortest text for a set of 0-based pages, e.g. [0,1,2,4] → "1-3, 5". */
export function formatPages(pages: Iterable<number>): string {
  const sorted = [...new Set(pages)].sort((a, b) => a - b);
  const parts: string[] = [];
  for (let i = 0; i < sorted.length; ) {
    let j = i;
    while (j + 1 < sorted.length && sorted[j + 1] === sorted[j]! + 1) j++;
    parts.push(i === j ? `${sorted[i]! + 1}` : `${sorted[i]! + 1}-${sorted[j]! + 1}`);
    i = j + 1;
  }
  return parts.join(', ');
}

/** Toggles a page; with `range`, selects everything between the last toggled page and this one. */
export function togglePage(selected: readonly number[], index: number, range: boolean, anchor: number | null): number[] {
  const set = new Set(selected);
  if (range && anchor !== null) {
    const [lo, hi] = anchor < index ? [anchor, index] : [index, anchor];
    for (let i = lo; i <= hi; i++) set.add(i);
  } else if (set.has(index)) set.delete(index);
  else set.add(index);
  return [...set].sort((a, b) => a - b);
}

/** Which pages go into which output file. */
export function groupsFor(mode: SplitMode, pages: readonly number[], total: number, chunk: number): number[][] {
  if (mode === 'extract') return pages.length ? [[...pages]] : [];
  if (mode === 'each') return pages.map((p) => [p]);
  const size = Math.max(1, Math.floor(chunk));
  const out: number[][] = [];
  for (let i = 0; i < total; i += size) out.push(Array.from({ length: Math.min(size, total - i) }, (_, k) => i + k));
  return out;
}

export function outputNames(fileName: string, mode: SplitMode, groups: readonly (readonly number[])[]): string[] {
  const base = fileName.replace(/\.pdf$/i, '').trim() || 'document';
  const width = String(groups.length).length;
  return groups.map((g, i) => {
    if (mode === 'extract') return `${base}-pages-${formatPages(g).replace(/, /g, '_')}.pdf`;
    if (mode === 'each') return `${base}-page-${g[0]! + 1}.pdf`;
    return `${base}-part-${String(i + 1).padStart(width, '0')}.pdf`;
  });
}
