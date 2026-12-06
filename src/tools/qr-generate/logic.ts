/**
 * QR codes: payload builders for the common formats, the encoder (qrcode-generator, MIT) fed with
 * UTF-8 bytes, and an SVG writer of our own. Pure and DOM-free, so tests can decode the result.
 */
import qrcode from 'qrcode-generator';

export const levels = ['L', 'M', 'Q', 'H'] as const;
export type Level = (typeof levels)[number];

export const modes = ['text', 'wifi', 'contact', 'email', 'phone'] as const;
export type Mode = (typeof modes)[number];

export interface Matrix {
  /** Modules per side, without the quiet zone. */
  readonly size: number;
  /** 1 = dark, row by row. */
  readonly dark: Uint8Array;
  /** QR version 1–40. */
  readonly version: number;
  /** Payload length in bytes (UTF-8). */
  readonly bytes: number;
}

export type EncodeError = 'empty' | 'tooLong';

/** Byte capacity of version 40 per error-correction level (ISO/IEC 18004 table 7). */
export const MAX_BYTES: Record<Level, number> = { L: 2953, M: 2331, Q: 1663, H: 1273 };

export function encode(text: string, level: Level): Matrix | { error: EncodeError; bytes: number } {
  const utf8 = new TextEncoder().encode(text);
  if (utf8.length === 0) return { error: 'empty', bytes: 0 };
  if (utf8.length > MAX_BYTES[level]) return { error: 'tooLong', bytes: utf8.length };
  // The library maps each char code to one byte, so hand it UTF-8 as a "binary string".
  let bin = '';
  for (const b of utf8) bin += String.fromCharCode(b);
  const qr = qrcode(0, level);
  qr.addData(bin, 'Byte');
  try {
    qr.make();
  } catch {
    return { error: 'tooLong', bytes: utf8.length };
  }
  const size = qr.getModuleCount();
  const dark = new Uint8Array(size * size);
  for (let r = 0; r < size; r++) for (let c = 0; c < size; c++) dark[r * size + c] = qr.isDark(r, c) ? 1 : 0;
  return { size, dark, version: (size - 17) / 4, bytes: utf8.length };
}

/* ---------- Payloads ---------- */

/** Wi-Fi: the de-facto "WIFI:" format read by Android and iOS cameras. */
export interface Wifi {
  readonly ssid: string;
  readonly password: string;
  readonly security: 'WPA' | 'WEP' | 'nopass';
  readonly hidden: boolean;
}
const wifiEscape = (s: string) => s.replace(/([\\;,:"])/g, '\\$1');

export function wifiPayload(w: Wifi): string {
  if (!w.ssid) return '';
  const parts = [`T:${w.security}`, `S:${wifiEscape(w.ssid)}`];
  if (w.security !== 'nopass') parts.push(`P:${wifiEscape(w.password)}`);
  if (w.hidden) parts.push('H:true');
  return `WIFI:${parts.join(';')};;`;
}

export interface Contact {
  readonly first: string;
  readonly last: string;
  readonly org: string;
  readonly title: string;
  readonly phone: string;
  readonly email: string;
  readonly url: string;
  readonly street: string;
  readonly city: string;
  readonly region: string;
  readonly postcode: string;
  readonly country: string;
  readonly note: string;
}
export const contactFields = ['first', 'last', 'org', 'title', 'phone', 'email', 'url', 'street', 'city', 'region', 'postcode', 'country', 'note'] as const;

/** vCard text escaping (RFC 6350 §3.4): backslash, comma, semicolon and newlines. */
const vEscape = (s: string) => s.replace(/\\/g, '\\\\').replace(/,/g, '\\,').replace(/;/g, '\\;').replace(/\r\n|\r|\n/g, '\\n');

/** vCard 3.0: the version phone contact apps read most reliably. */
export function vcardPayload(c: Contact): string {
  const name = [c.first, c.last].map((s) => s.trim()).filter(Boolean).join(' ') || c.org.trim();
  if (!name && !c.phone.trim() && !c.email.trim()) return '';
  const lines = ['BEGIN:VCARD', 'VERSION:3.0', `N:${vEscape(c.last.trim())};${vEscape(c.first.trim())};;;`, `FN:${vEscape(name)}`];
  if (c.org.trim()) lines.push(`ORG:${vEscape(c.org.trim())}`);
  if (c.title.trim()) lines.push(`TITLE:${vEscape(c.title.trim())}`);
  if (c.phone.trim()) lines.push(`TEL;TYPE=CELL:${vEscape(c.phone.trim())}`);
  if (c.email.trim()) lines.push(`EMAIL:${vEscape(c.email.trim())}`);
  if (c.url.trim()) lines.push(`URL:${vEscape(c.url.trim())}`);
  const adr = [c.street, c.city, c.region, c.postcode, c.country].map((s) => vEscape(s.trim()));
  if (adr.some(Boolean)) lines.push(`ADR:;;${adr.join(';')}`);
  if (c.note.trim()) lines.push(`NOTE:${vEscape(c.note.trim())}`);
  lines.push('END:VCARD');
  return lines.join('\r\n');
}

export interface Email {
  readonly to: string;
  readonly subject: string;
  readonly body: string;
}
export function emailPayload(e: Email): string {
  if (!e.to.trim()) return '';
  const q = [e.subject && `subject=${encodeURIComponent(e.subject.toWellFormed())}`, e.body && `body=${encodeURIComponent(e.body.toWellFormed())}`].filter(Boolean).join('&');
  return `mailto:${e.to.trim()}${q ? `?${q}` : ''}`;
}

/** tel: keeps only what dialers understand (+, digits, and * # for codes). */
export function phonePayload(number: string): string {
  const n = number.replace(/[^\d+*#]/g, '');
  return n ? `tel:${n}` : '';
}

/* ---------- Drawing ---------- */

export interface Logo {
  /** Image URL (a data: URL for downloads). */
  readonly href: string;
  /** Width over height. */
  readonly aspect: number;
}

/** Share of the code's width a logo may take. With level H (30% recovery) this stays readable. */
export const LOGO_SHARE = 0.2;

/** The square (in modules, quiet zone excluded) cleared for a logo, centered and with a 1-module border. */
export function logoBox(size: number): { start: number; span: number } {
  let span = Math.round(size * LOGO_SHARE) + 2;
  if ((size - span) % 2) span += 1;
  return { start: (size - span) / 2, span };
}

/** One SVG path for all dark modules, row runs merged, so the file stays small and edges crisp. */
export function modulePath(m: Matrix, margin: number, clear?: { start: number; span: number }): string {
  const parts: string[] = [];
  const cleared = (r: number, c: number) => clear !== undefined && r >= clear.start && r < clear.start + clear.span && c >= clear.start && c < clear.start + clear.span;
  for (let r = 0; r < m.size; r++) {
    let c = 0;
    while (c < m.size) {
      if (!m.dark[r * m.size + c] || cleared(r, c)) {
        c++;
        continue;
      }
      const start = c;
      while (c < m.size && m.dark[r * m.size + c] && !cleared(r, c)) c++;
      parts.push(`M${start + margin} ${r + margin}h${c - start}v1h${start - c}z`);
    }
  }
  return parts.join('');
}

export interface Style {
  readonly fg: string;
  /** 'transparent' leaves the background out. */
  readonly bg: string;
  readonly margin: number;
}

const xmlAttr = (s: string) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

/** A standalone SVG file. Colors must already be validated CSS colors. */
export function toSvg(m: Matrix, style: Style, logo?: Logo): string {
  const total = m.size + style.margin * 2;
  const box = logo ? logoBox(m.size) : undefined;
  const out = [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${total} ${total}" width="${total * 8}" height="${total * 8}" shape-rendering="crispEdges">`,
  ];
  if (style.bg !== 'transparent') out.push(`<rect width="${total}" height="${total}" fill="${xmlAttr(style.bg)}"/>`);
  out.push(`<path fill="${xmlAttr(style.fg)}" d="${modulePath(m, style.margin, box)}"/>`);
  if (logo && box) {
    const r = logoRect(m.size, style.margin, logo.aspect);
    out.push(`<image href="${xmlAttr(logo.href)}" x="${r.x}" y="${r.y}" width="${r.w}" height="${r.h}" preserveAspectRatio="xMidYMid meet"/>`);
  }
  out.push('</svg>');
  return out.join('');
}

/** Where the logo image goes (in module units, quiet zone included), inside the cleared box. */
export function logoRect(size: number, margin: number, aspect: number): { x: number; y: number; w: number; h: number } {
  const box = logoBox(size);
  const inner = box.span - 1; // half a module of air on each side
  const w = aspect >= 1 ? inner : inner * aspect;
  const h = aspect >= 1 ? inner / aspect : inner;
  const c = margin + size / 2;
  return { x: c - w / 2, y: c - h / 2, w, h };
}

/** Whether a module is dark once the logo area is cleared (for drawing to a canvas). */
export function darkAt(m: Matrix, r: number, c: number, withLogo: boolean): boolean {
  if (withLogo) {
    const b = logoBox(m.size);
    if (r >= b.start && r < b.start + b.span && c >= b.start && c < b.start + b.span) return false;
  }
  return m.dark[r * m.size + c] === 1;
}
