/**
 * Text redaction: finds personal data with shared patterns (plus checksums for cards and IBANs)
 * and the user's own terms, then replaces every hit. Earlier kinds win where hits overlap.
 */
import { CARD_LIKE, EMAIL, IBAN_LIKE, ID_NUMBER, IPV4, IPV6, PHONE_LIKE, URL_LIKE, ibanValid, isPhone, luhn, trimUrl } from '../../lib/text-patterns';

export const kinds = ['cards', 'ibans', 'ids', 'emails', 'urls', 'ips', 'phones', 'custom'] as const;
export type RedactKind = (typeof kinds)[number];
export type Style = 'label' | 'blocks' | 'stars';

export interface RedactOptions {
  kinds: Readonly<Record<RedactKind, boolean>>;
  /** One term per line or comma. Matched ignoring case. */
  terms: string;
  style: Style;
}

export interface Hit {
  start: number;
  end: number;
  kind: RedactKind;
}

const LABELS: Record<RedactKind, string> = { cards: 'CARD', ibans: 'IBAN', ids: 'ID', emails: 'EMAIL', urls: 'URL', ips: 'IP', phones: 'PHONE', custom: 'REDACTED' };

function* matches(text: string, kind: RedactKind, terms: string): Generator<[number, number]> {
  const each = (re: RegExp, keep: (s: string) => boolean = () => true, trim: (s: string) => string = (s) => s) =>
    [...text.matchAll(re)].filter((m) => keep(m[0])).map((m): [number, number] => [m.index, m.index + trim(m[0]).length]);
  switch (kind) {
    case 'cards':
      yield* each(CARD_LIKE, (s) => luhn(s.replace(/\D/g, '')));
      break;
    case 'ibans':
      yield* each(IBAN_LIKE, ibanValid);
      break;
    case 'ids':
      yield* each(ID_NUMBER);
      break;
    case 'emails':
      yield* each(EMAIL);
      break;
    case 'urls':
      yield* each(URL_LIKE, () => true, trimUrl);
      break;
    case 'ips':
      yield* each(IPV4);
      yield* each(IPV6, (s) => /[a-f]|::/i.test(s) || s.split(':').length === 8);
      break;
    case 'phones':
      yield* each(PHONE_LIKE, isPhone);
      break;
    case 'custom': {
      const list = terms
        .split(/[\n,]/)
        .map((t) => t.trim())
        .filter(Boolean)
        .sort((a, b) => b.length - a.length);
      if (!list.length) break;
      const re = new RegExp(list.map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|'), 'giu');
      yield* each(re);
    }
  }
}

export function findHits(text: string, o: Pick<RedactOptions, 'kinds' | 'terms'>): Hit[] {
  const taken: Hit[] = [];
  // Built-in kinds first, so a name inside an email hides the whole address, not just the name.
  for (const kind of kinds) {
    if (!o.kinds[kind]) continue;
    for (const [start, end] of matches(text, kind, o.terms)) {
      if (end <= start) continue;
      if (taken.some((h) => start < h.end && end > h.start)) continue;
      taken.push({ start, end, kind });
    }
  }
  return taken.sort((a, b) => a.start - b.start);
}

function mask(original: string, kind: RedactKind, style: Style): string {
  if (style === 'label') return `[${LABELS[kind]}]`;
  if (style === 'stars') return '*****';
  // One block per character, keeping spaces so the layout stays readable.
  return [...original].map((c) => (/\s/.test(c) ? c : '█')).join('');
}

export function redact(text: string, o: RedactOptions): { text: string; counts: Partial<Record<RedactKind, number>> } {
  const hits = findHits(text, o);
  const counts: Partial<Record<RedactKind, number>> = {};
  let out = '';
  let at = 0;
  for (const h of hits) {
    out += text.slice(at, h.start) + mask(text.slice(h.start, h.end), h.kind, o.style);
    at = h.end;
    counts[h.kind] = (counts[h.kind] ?? 0) + 1;
  }
  return { text: out + text.slice(at), counts };
}
