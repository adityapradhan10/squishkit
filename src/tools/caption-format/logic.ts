/**
 * Caption formatting and per-platform length checks. Platforms count differently:
 * - X weighs characters (most Latin text 1, CJK and emoji 2, every link 23), per twitter-text v3.
 * - Mastodon counts characters, with every link as 23.
 * - The others are counted as graphemes (what a person sees as one character).
 * Limits were checked in December 2026 and live in this one table.
 */
import { HASHTAG, URL_LIKE, trimUrl } from '../../lib/text-patterns';

export type Counter = 'x' | 'mastodon' | 'graphemes';
export interface Platform {
  readonly id: 'x' | 'bluesky' | 'threads' | 'mastodon' | 'instagram' | 'linkedin';
  readonly limit: number;
  readonly counter: Counter;
  /** Instagram allows at most 30 hashtags. */
  readonly maxHashtags?: number;
  /** Characters shown before “more”. */
  readonly fold?: number;
}

export const platforms: readonly Platform[] = [
  { id: 'x', limit: 280, counter: 'x' },
  { id: 'bluesky', limit: 300, counter: 'graphemes' },
  { id: 'threads', limit: 500, counter: 'graphemes' },
  { id: 'mastodon', limit: 500, counter: 'mastodon' },
  { id: 'instagram', limit: 2200, counter: 'graphemes', maxHashtags: 30, fold: 125 },
  { id: 'linkedin', limit: 3000, counter: 'graphemes' },
];

const URL_WEIGHT = 23;

function urlRanges(text: string): [number, number][] {
  return [...text.matchAll(URL_LIKE)].map((m) => [m.index, m.index + trimUrl(m[0]).length]);
}

/** twitter-text v3: code points in these ranges weigh 1, everything else 2; an emoji sequence weighs 2. */
function xWeight(segment: string): number {
  if (/\p{Extended_Pictographic}|\p{Regional_Indicator}/u.test(segment)) return 2;
  let w = 0;
  for (const ch of segment) {
    const c = ch.codePointAt(0) ?? 0;
    w += c <= 4351 || (c >= 8192 && c <= 8205) || (c >= 8208 && c <= 8223) || (c >= 8242 && c <= 8247) ? 1 : 2;
  }
  return w;
}

const graphemes = (s: string) => [...new Intl.Segmenter('en', { granularity: 'grapheme' }).segment(s)].map((g) => g.segment);

export function countFor(text: string, counter: Counter): number {
  if (counter === 'graphemes') return graphemes(text).length;
  const text2 = text.normalize('NFC');
  let n = 0;
  let at = 0;
  for (const [start, end] of urlRanges(text2)) {
    const before = text2.slice(at, start);
    n += counter === 'x' ? graphemes(before).reduce((s, g) => s + xWeight(g), 0) : [...before].length;
    n += URL_WEIGHT;
    at = end;
  }
  const rest = text2.slice(at);
  return n + (counter === 'x' ? graphemes(rest).reduce((s, g) => s + xWeight(g), 0) : [...rest].length);
}

export const hashtags = (text: string) => [...text.matchAll(HASHTAG)].map((m) => m[0]);

export interface FormatOptions {
  /** Move every hashtag to the end, in a block after a blank line. */
  tagsToEnd: boolean;
  dedupeTags: boolean;
  /** Put an invisible braille blank (U+2800) on empty lines, for apps that drop blank lines. */
  keepBlankLines: boolean;
}

export function formatCaption(text: string, o: FormatOptions): string {
  if (text.trim() === '') return '';
  let t = text.replace(/\r\n?/g, '\n').replace(/[ \t]+$/gm, '');
  if (o.tagsToEnd || o.dedupeTags) {
    const tags = hashtags(t);
    const seen = new Set<string>();
    const unique = tags.filter((tag) => {
      const k = tag.toLocaleLowerCase();
      if (seen.has(k)) return false;
      seen.add(k);
      return true;
    });
    if (o.tagsToEnd) {
      t = t
        .replace(HASHTAG, '')
        .replace(/[ \t]{2,}/g, ' ')
        .replace(/[ \t]+$/gm, '')
        .replace(/^[ \t]+/gm, '')
        .replace(/\n{3,}/g, '\n\n')
        .trim();
      const block = (o.dedupeTags ? unique : tags).join(' ');
      t = block ? `${t}\n\n${block}` : t;
    } else {
      const kept = new Set<string>();
      t = t
        .replace(HASHTAG, (tag) => {
          const k = tag.toLocaleLowerCase();
          if (kept.has(k)) return '';
          kept.add(k);
          return tag;
        })
        .replace(/[ \t]{2,}/g, ' ')
        .replace(/[ \t]+$/gm, '');
    }
  }
  if (o.keepBlankLines) t = t.replace(/^$/gm, '\u2800');
  return t;
}

export interface PlatformCheck {
  platform: Platform;
  count: number;
  over: number;
  tagsOver: number;
  /** The part people see before “more”, when the platform folds captions. */
  preview?: string;
}

export function check(text: string): PlatformCheck[] {
  const tagCount = hashtags(text).length;
  return platforms.map((p) => {
    const count = countFor(text, p.counter);
    const c: PlatformCheck = { platform: p, count, over: Math.max(0, count - p.limit), tagsOver: p.maxHashtags ? Math.max(0, tagCount - p.maxHashtags) : 0 };
    if (p.fold && count > p.fold) c.preview = graphemes(text).slice(0, p.fold).join('');
    return c;
  });
}
