/** Percent-encoding (RFC 3986) for URL parts, whole URLs and HTML form data. */
export type Scope = 'component' | 'url' | 'form';

export function urlEncode(input: string, scope: Scope): string {
  // A lone surrogate (half an emoji, say) makes encodeURI throw; it becomes U+FFFD, as in WHATWG URLs.
  const text = input.toWellFormed();
  if (scope === 'url') return encodeURI(text);
  const s = encodeURIComponent(text).replace(/[!'()*]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`);
  return scope === 'form' ? s.replace(/%20/g, '+') : s;
}

export type DecodeResult = { ok: true; text: string } | { ok: false; at: number };

/** Decodes % sequences (and + as space for form data); reports the first broken sequence. */
export function urlDecode(text: string, scope: Scope): DecodeResult {
  const s = scope === 'form' ? text.replace(/\+/g, ' ') : text;
  try {
    return { ok: true, text: decodeURIComponent(s) };
  } catch {
    // Find the first % that doesn't start a valid UTF-8 sequence.
    const re = /(?:%[0-9a-f]{2})+|%/gi;
    for (const m of s.matchAll(re)) {
      try {
        decodeURIComponent(m[0]);
      } catch {
        return { ok: false, at: m.index };
      }
    }
    return { ok: false, at: 0 };
  }
}
