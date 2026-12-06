import jsQR from 'jsqr';
import { describe, expect, it } from 'vitest';
import { darkAt, emailPayload, encode, levels, MAX_BYTES, modulePath, phonePayload, toSvg, vcardPayload, wifiPayload, type Level, type Matrix } from './logic';

/** Rasterize like the PNG export does, then read it back with an independent decoder. */
function decode(m: Matrix, withLogo = false): string | null {
  const scale = 4;
  const margin = 4;
  const px = (m.size + margin * 2) * scale;
  const rgba = new Uint8ClampedArray(px * px * 4).fill(255);
  for (let r = 0; r < m.size; r++)
    for (let c = 0; c < m.size; c++) {
      if (!darkAt(m, r, c, withLogo)) continue;
      for (let y = 0; y < scale; y++)
        for (let x = 0; x < scale; x++) {
          const i = (((r + margin) * scale + y) * px + (c + margin) * scale + x) * 4;
          rgba[i] = rgba[i + 1] = rgba[i + 2] = 0;
        }
    }
  const found = jsQR(rgba, px, px, { inversionAttempts: 'dontInvert' });
  return found ? new TextDecoder().decode(new Uint8Array(found.binaryData)) : null;
}

const ok = (text: string, level: Level = 'M') => {
  const m = encode(text, level);
  if ('error' in m) throw new Error(m.error);
  return m;
};

describe('encode', () => {
  it('round-trips through a decoder at every level, including non-Latin text and emoji', () => {
    const samples = ['https://example.com/a?b=1&c=2', 'नमस्ते दुनिया', 'مرحبا بالعالم', '你好，世界', 'Grüße 👋🏽', '12345678901234567890'];
    for (const level of levels) for (const s of samples) expect(decode(ok(s, level))).toBe(s);
  });
  it('reports size, version and byte count', () => {
    const m = ok('hello', 'L');
    expect(m.version).toBe(1);
    expect(m.size).toBe(21);
    expect(m.bytes).toBe(5);
    expect(ok('你好', 'L').bytes).toBe(6);
  });
  it('rejects empty and over-capacity input with the byte count', () => {
    expect(encode('', 'M')).toEqual({ error: 'empty', bytes: 0 });
    expect(encode('x'.repeat(MAX_BYTES.H + 1), 'H')).toEqual({ error: 'tooLong', bytes: MAX_BYTES.H + 1 });
    const big = ok('y'.repeat(MAX_BYTES.L), 'L');
    expect(big.version).toBe(40);
    expect(decode(big)).toBe('y'.repeat(MAX_BYTES.L));
  });
  it('still decodes at level H with the center cleared for a logo, across versions', () => {
    for (const n of [10, 60, 150, 400, 900]) {
      const text = 'https://example.org/'.padEnd(n, 'q');
      expect(decode(ok(text, 'H'), true)).toBe(text);
    }
  });
});

describe('payloads', () => {
  it('Wi-Fi escapes special characters and omits the password for open networks', () => {
    expect(wifiPayload({ ssid: 'Café;Net', password: 'p:a\\ss,"', security: 'WPA', hidden: false })).toBe('WIFI:T:WPA;S:Café\\;Net;P:p\\:a\\\\ss\\,\\";;');
    expect(wifiPayload({ ssid: 'Guest', password: 'ignored', security: 'nopass', hidden: true })).toBe('WIFI:T:nopass;S:Guest;H:true;;');
    expect(wifiPayload({ ssid: '', password: 'x', security: 'WPA', hidden: false })).toBe('');
  });
  it('vCard 3.0 with escaping and only the filled fields', () => {
    const v = vcardPayload({ first: 'Ana', last: 'López', org: 'Acme, Inc.', title: '', phone: '+34 600 000 000', email: 'ana@example.com', url: '', street: 'Calle 1; 2º', city: 'Madrid', region: '', postcode: '28001', country: 'España', note: 'line1\nline2' });
    expect(v.split('\r\n')).toEqual([
      'BEGIN:VCARD',
      'VERSION:3.0',
      'N:López;Ana;;;',
      'FN:Ana López',
      'ORG:Acme\\, Inc.',
      'TEL;TYPE=CELL:+34 600 000 000',
      'EMAIL:ana@example.com',
      'ADR:;;Calle 1\\; 2º;Madrid;;28001;España',
      'NOTE:line1\\nline2',
      'END:VCARD',
    ]);
    const empty = { first: '', last: '', org: '', title: '', phone: '', email: '', url: '', street: '', city: '', region: '', postcode: '', country: '', note: '' };
    expect(vcardPayload(empty)).toBe('');
    expect(decode(ok(v))).toBe(v);
  });
  it('mailto and tel', () => {
    expect(emailPayload({ to: 'a@b.co', subject: 'Hi & bye', body: '' })).toBe('mailto:a@b.co?subject=Hi%20%26%20bye');
    expect(emailPayload({ to: ' ', subject: 'x', body: 'y' })).toBe('');
    expect(phonePayload('+1 (555) 010-0199')).toBe('tel:+15550100199');
    expect(phonePayload('abc')).toBe('');
  });
});

describe('svg', () => {
  it('merges runs into one path and escapes attributes', () => {
    const m = ok('hi', 'L');
    const d = modulePath(m, 4);
    expect(d.startsWith('M4 4h7v1h-7z')).toBe(true); // top-left finder row
    const svg = toSvg(m, { fg: '#000', bg: 'transparent', margin: 4 }, { href: 'data:image/png;base64,AA"<', aspect: 2 });
    expect(svg).not.toContain('<rect');
    expect(svg).toContain('href="data:image/png;base64,AA&quot;&lt;"');
    expect(svg).toContain('viewBox="0 0 29 29"');
  });
});
