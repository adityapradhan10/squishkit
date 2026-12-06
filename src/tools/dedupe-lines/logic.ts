/** Duplicate-line removal with sorting. Comparison keys can ignore case and surrounding spaces. */
export interface DedupeOptions {
  ignoreCase: boolean;
  trim: boolean;
  dropEmpty: boolean;
  keep: 'first' | 'last';
  /** unique: every distinct line once · once: lines that appear only once · dupes: lines that repeat, once each */
  mode: 'unique' | 'once' | 'dupes';
  sort: 'none' | 'asc' | 'desc' | 'count';
}

export const defaultOptions: DedupeOptions = { ignoreCase: false, trim: true, dropEmpty: true, keep: 'first', mode: 'unique', sort: 'none' };

export interface DedupeResult {
  lines: string[];
  total: number;
  distinct: number;
  removed: number;
  /** How many times each kept line appeared. */
  counts: number[];
}

export function dedupeLines(text: string, o: DedupeOptions, tag = 'en'): DedupeResult {
  if (text === '') return { lines: [], total: 0, distinct: 0, removed: 0, counts: [] };
  const lines = text.replace(/\r\n?/g, '\n').replace(/\n$/, '').split('\n');
  const key = (l: string) => {
    const k = o.trim ? l.trim() : l;
    return o.ignoreCase ? k.toLocaleLowerCase(tag) : k;
  };
  const groups = new Map<string, { line: string; count: number; order: number }>();
  let total = 0;
  lines.forEach((raw, i) => {
    const line = o.trim ? raw.trim() : raw;
    if (o.dropEmpty && line.trim() === '') return;
    total++;
    const k = key(raw);
    const g = groups.get(k);
    if (!g) groups.set(k, { line, count: 1, order: i });
    else {
      g.count++;
      if (o.keep === 'last') {
        g.line = line;
        g.order = i;
      }
    }
  });
  let kept = [...groups.values()];
  if (o.mode === 'once') kept = kept.filter((g) => g.count === 1);
  if (o.mode === 'dupes') kept = kept.filter((g) => g.count > 1);
  kept.sort((a, b) => a.order - b.order);
  const collator = new Intl.Collator(tag, { numeric: true, sensitivity: o.ignoreCase ? 'accent' : 'variant' });
  if (o.sort === 'asc') kept.sort((a, b) => collator.compare(a.line, b.line));
  if (o.sort === 'desc') kept.sort((a, b) => collator.compare(b.line, a.line));
  if (o.sort === 'count') kept.sort((a, b) => b.count - a.count || a.order - b.order);
  return { lines: kept.map((g) => g.line), total, distinct: groups.size, removed: total - kept.length, counts: kept.map((g) => g.count) };
}
