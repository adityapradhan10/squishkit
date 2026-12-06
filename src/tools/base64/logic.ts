/** Base64 for text (UTF-8) and raw bytes, standard or URL-safe, with forgiving decoding. */
export interface EncodeOptions {
  urlSafe: boolean;
  /** Break lines every 76 characters (MIME). */
  wrap: boolean;
}

export function bytesToBase64(bytes: Uint8Array, o: EncodeOptions = { urlSafe: false, wrap: false }): string {
  let bin = '';
  const CHUNK = 0x8000;
  for (let i = 0; i < bytes.length; i += CHUNK) bin += String.fromCharCode(...bytes.subarray(i, i + CHUNK));
  let s = btoa(bin);
  if (o.urlSafe) s = s.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  if (o.wrap) s = s.replace(/(.{76})(?=.)/g, '$1\n');
  return s;
}

export const encodeText = (text: string, o?: EncodeOptions) => bytesToBase64(new TextEncoder().encode(text), o);

export type DecodeResult = { ok: true; bytes: Uint8Array; mime: string | null } | { ok: false; at: number };

/**
 * Accepts standard and URL-safe alphabets, missing padding, whitespace and line breaks, and a
 * `data:…;base64,` prefix (whose type is returned). Reports the first bad character's position.
 */
export function decodeBase64(input: string): DecodeResult {
  let s = input.trim();
  let mime: string | null = null;
  const data = /^data:([^;,]*)(?:;[^,]*)?;base64,/i.exec(s);
  if (data) {
    mime = data[1] || null;
    s = s.slice(data[0].length);
  }
  const offset = input.length - input.trimStart().length + (data ? data[0].length : 0);
  const bad = /[^A-Za-z0-9+/\-_=\s]/.exec(s);
  if (bad) return { ok: false, at: offset + bad.index };
  let clean = s.replace(/\s+/g, '').replace(/-/g, '+').replace(/_/g, '/');
  const pad = clean.indexOf('=');
  if (pad !== -1 && !/^=*$/.test(clean.slice(pad))) return { ok: false, at: offset + s.indexOf('=') };
  clean = clean.replace(/=+$/, '');
  if (clean.length % 4 === 1) return { ok: false, at: input.length };
  clean += '='.repeat((4 - (clean.length % 4)) % 4);
  const bin = atob(clean);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return { ok: true, bytes, mime };
}

/** Text if the bytes are valid UTF-8 without control characters (other than tab and line breaks). */
export function asText(bytes: Uint8Array): string | null {
  try {
    const text = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
    for (const ch of text) {
      const c = ch.charCodeAt(0);
      if ((c < 32 && c !== 9 && c !== 10 && c !== 13) || c === 127) return null;
    }
    return text;
  } catch {
    return null;
  }
}
