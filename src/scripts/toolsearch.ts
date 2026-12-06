/**
 * Fuzzy tool search for the sidebar, loaded on the first keystroke: uFuzzy over the prebuilt
 * same-origin index, which holds each tool's title and keywords in the page language and English.
 */
import uFuzzy from '@leeoniya/ufuzzy';
import { loadIndex } from './strings';

const uf = new uFuzzy({
  unicode: true,
  interSplit: "[^\\p{L}\\p{M}\\d']+",
  intraSplit: '\\p{Ll}\\p{Lu}',
  intraBound: '\\p{L}\\d|\\d\\p{L}|\\p{Ll}\\p{Lu}',
  intraChars: "[\\p{L}\\p{M}\\d']",
  intraContr: "'\\p{L}{1,2}\\b",
});

/** Tool ids matching the query, best first. */
export async function rank(query: string): Promise<string[]> {
  const items = (await loadIndex()).tools;
  const needle = query.trim().toLowerCase();
  if (!needle) return items.map((t) => t.id);
  const hay = items.map((t) => t.hay);
  const [idxs, info, order] = uf.search(hay, needle, 0, 1e3);
  if (idxs && info && order) return order.map((o) => items[info.idx[o]!]!.id);
  if (idxs && idxs.length) return idxs.map((i) => items[i]!.id);
  // Scripts without word boundaries (e.g. Chinese) or very short queries: plain substring match.
  return items.filter((t) => t.hay.includes(needle)).map((t) => t.id);
}
