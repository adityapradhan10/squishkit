/**
 * URL parsing with the browser's own URL parser (WHATWG), plus our query editor that rewrites only
 * the parameters you change, so the rest of the URL keeps its exact spelling.
 */

export type Parsed = { readonly ok: 'empty' } | { readonly ok: false } | { readonly ok: true; readonly url: URL; readonly assumed: boolean };

/** Parses a URL; "example.com/x" is read as https://example.com/x (assumed: true). */
export function parseUrl(text: string): Parsed {
  const s = text.trim();
  if (!s) return { ok: 'empty' };
  if (/^[a-z][a-z\d+.-]*:/i.test(s) && !/^[^:/?#]+:\d+(?:[/?#]|$)/.test(s)) {
    try {
      return { ok: true, url: new URL(s), assumed: false };
    } catch {
      return { ok: false };
    }
  }
  try {
    const url = new URL(`https://${s.replace(/^\/\//, '')}`);
    if (url.hostname.includes('.') || url.hostname === 'localhost' || url.hostname.startsWith('[')) return { ok: true, url, assumed: true };
  } catch {
    // fall through
  }
  return { ok: false };
}

// ── Punycode (RFC 3492) decoding, to show internationalised host names as people write them ──

const BASE = 36;
const T_MIN = 1;
const T_MAX = 26;

function adapt(delta: number, points: number, first: boolean): number {
  let d = first ? Math.floor(delta / 700) : delta >> 1;
  d += Math.floor(d / points);
  let k = 0;
  for (; d > ((BASE - T_MIN) * T_MAX) >> 1; k += BASE) d = Math.floor(d / (BASE - T_MIN));
  return k + Math.floor(((BASE - T_MIN + 1) * d) / (d + 38));
}

function digit(c: number): number {
  if (c >= 48 && c <= 57) return c - 22;
  if (c >= 65 && c <= 90) return c - 65;
  if (c >= 97 && c <= 122) return c - 97;
  return BASE;
}

/** Decodes one punycode label (without "xn--"); throws on bad input. */
export function decodePunycode(input: string): string {
  const out: number[] = [];
  let n = 128;
  let i = 0;
  let bias = 72;
  const b = Math.max(0, input.lastIndexOf('-'));
  for (let j = 0; j < b; j++) out.push(input.charCodeAt(j));
  for (let idx = b > 0 ? b + 1 : 0; idx < input.length; ) {
    const old = i;
    let w = 1;
    for (let k = BASE; ; k += BASE) {
      if (idx >= input.length) throw new RangeError('punycode');
      const d = digit(input.charCodeAt(idx++));
      if (d >= BASE) throw new RangeError('punycode');
      i += d * w;
      const t = k <= bias ? T_MIN : k >= bias + T_MAX ? T_MAX : k - bias;
      if (d < t) break;
      w *= BASE - t;
    }
    const len = out.length + 1;
    bias = adapt(i - old, len, old === 0);
    n += Math.floor(i / len);
    i %= len;
    if (n > 0x10ffff) throw new RangeError('punycode');
    out.splice(i++, 0, n);
  }
  return String.fromCodePoint(...out);
}

/** "xn--mgbh0fb.xn--kgbechtv" → "مثال.إختبار"; labels that fail to decode stay as they are. */
export function unicodeHost(host: string): string {
  return host
    .split('.')
    .map((label) => {
      if (!/^xn--/i.test(label)) return label;
      try {
        return decodePunycode(label.slice(4).toLowerCase());
      } catch {
        return label;
      }
    })
    .join('.');
}

function safe(decode: (s: string) => string, s: string): string {
  try {
    return decode(s);
  } catch {
    return s;
  }
}

/** Percent-decoding that leaves malformed sequences alone. */
export const decodeComponent = (s: string) => safe(decodeURIComponent, s);

/** The URL as a person would type it: Unicode host, decoded path, query and fragment. */
export function readable(url: URL): string {
  if (!url.host) return safe(decodeURI, url.href);
  const user = url.username ? `${url.username}${url.password ? `:${url.password}` : ''}@` : '';
  const host = unicodeHost(url.hostname) + (url.port ? `:${url.port}` : '');
  return `${url.protocol}//${safe(decodeURI, user)}${host}${safe(decodeURI, url.pathname)}${safe(decodeURI, url.search)}${safe(decodeURI, url.hash)}`;
}

export const defaultPorts: Record<string, string> = { 'http:': '80', 'https:': '443', 'ws:': '80', 'wss:': '443', 'ftp:': '21' };

// ── Query editing on the text itself ─────────────────────────────────────────────────────────

export interface Param {
  readonly key: string;
  readonly value: string;
  /** The exact text from the URL; null once edited (then it is encoded afresh). */
  readonly raw: string | null;
}

/** Splits URL text into what comes before the query, the query (without "?"), and the fragment (with "#"). */
export function splitQuery(text: string): { before: string; query: string | null; hash: string } {
  const s = text.trim();
  const h = s.indexOf('#');
  const main = h < 0 ? s : s.slice(0, h);
  const hash = h < 0 ? '' : s.slice(h);
  const q = main.indexOf('?');
  return q < 0 ? { before: main, query: null, hash } : { before: main.slice(0, q), query: main.slice(q + 1), hash };
}

const formDecode = (s: string) => decodeComponent(s.replaceAll('+', ' '));

export function parseQuery(query: string | null): Param[] {
  if (!query) return [];
  return query
    .split('&')
    .filter(Boolean)
    .map((raw) => {
      const eq = raw.indexOf('=');
      return eq < 0 ? { key: formDecode(raw), value: '', raw } : { key: formDecode(raw.slice(0, eq)), value: formDecode(raw.slice(eq + 1)), raw };
    });
}

const encode = (s: string) => encodeURIComponent(s.toWellFormed()).replace(/%20/g, '+');

/** Writes params back into the URL text; untouched ones keep their exact original spelling. */
export function withParams(text: string, params: readonly Param[]): string {
  const { before, hash } = splitQuery(text);
  const query = params.map((p) => p.raw ?? (p.value === '' && p.key !== '' ? `${encode(p.key)}=` : `${encode(p.key)}=${encode(p.value)}`)).join('&');
  return `${before}${query ? `?${query}` : ''}${hash}`;
}

/** Advertising and email click identifiers that only track you. */
const TRACKING = new Set(['fbclid', 'gclid', 'gclsrc', 'dclid', 'gbraid', 'wbraid', 'msclkid', 'yclid', 'twclid', 'ttclid', 'igshid', 'li_fat_id', 'mc_cid', 'mc_eid', '_hsenc', '_hsmi', 'mkt_tok', 'oly_anon_id', 'oly_enc_id', 'vero_id', 'wickedid', 's_cid', 'srsltid', '_ga', '_gl']);

export function isTracking(key: string): boolean {
  const k = key.toLowerCase();
  return k.startsWith('utm_') || TRACKING.has(k);
}

export function sortParams(params: readonly Param[]): Param[] {
  return [...params].sort((a, b) => (a.key < b.key ? -1 : a.key > b.key ? 1 : 0));
}
