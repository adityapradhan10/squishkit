/** Pulls emails, links, phone numbers, numbers, hashtags and @mentions out of any text. */
import { EMAIL, HASHTAG, MENTION, NUMBER, PHONE_LIKE, URL_LIKE, isPhone, trimUrl } from '../../lib/text-patterns';

export const kinds = ['emails', 'urls', 'phones', 'numbers', 'hashtags', 'mentions'] as const;
export type ExtractKind = (typeof kinds)[number];

const PATTERNS: Record<ExtractKind, RegExp> = { emails: EMAIL, urls: URL_LIKE, phones: PHONE_LIKE, numbers: NUMBER, hashtags: HASHTAG, mentions: MENTION };

export function extract(text: string, kind: ExtractKind): string[] {
  const found: string[] = [];
  for (const m of text.matchAll(PATTERNS[kind])) {
    let v = m[0];
    if (kind === 'urls') v = trimUrl(v);
    if (kind === 'phones') {
      if (!isPhone(v)) continue;
      v = v.trim();
    }
    found.push(v);
  }
  return found;
}

export interface ListOptions {
  unique: boolean;
  sort: boolean;
}

export function finish(items: string[], o: ListOptions, tag = 'en'): string[] {
  let out = items;
  if (o.unique) {
    const seen = new Set<string>();
    out = out.filter((x) => {
      const k = x.toLocaleLowerCase(tag);
      if (seen.has(k)) return false;
      seen.add(k);
      return true;
    });
  }
  if (o.sort) out = [...out].sort(new Intl.Collator(tag, { numeric: true }).compare);
  return out;
}
