/**
 * Decodes a JWS compact token (header.payload.signature). Decoding only: the signature is NOT
 * verified, and the UI says so. Encrypted tokens (JWE, five parts) can't be read without the key.
 */
import { base64UrlDecode } from '../../lib/sniff';

export type JwtError = 'parts' | 'encrypted' | 'base64' | 'headerJson';

export interface TimeClaim {
  readonly name: 'exp' | 'nbf' | 'iat';
  readonly date: Date;
}

export interface Decoded {
  readonly header: Record<string, unknown>;
  readonly headerText: string;
  /** Pretty JSON, or the raw payload text when it isn't JSON. */
  readonly payloadText: string;
  readonly payload: Record<string, unknown> | null;
  readonly signature: string;
  readonly times: TimeClaim[];
  readonly status: 'valid' | 'expired' | 'notYet' | 'noExpiry';
}

export type DecodeResult = { ok: true; value: Decoded } | { ok: false; error: JwtError } | { ok: 'empty' };

const B64URL = /^[A-Za-z0-9_-]*$/;
const utf8 = new TextDecoder('utf-8', { fatal: true });

function decodePart(part: string): string | null {
  if (!B64URL.test(part) || part.length % 4 === 1) return null;
  try {
    return utf8.decode(base64UrlDecode(part));
  } catch {
    return null;
  }
}

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);

export function decodeJwt(input: string, now = Date.now()): DecodeResult {
  const token = input.trim().replace(/^Bearer\s+/i, '').replace(/\s+/g, '');
  if (!token) return { ok: 'empty' };
  const parts = token.split('.');
  if (parts.length === 5) return { ok: false, error: 'encrypted' };
  if (parts.length !== 3) return { ok: false, error: 'parts' };
  const [h = '', p = '', s = ''] = parts;
  const headerRaw = decodePart(h);
  const payloadRaw = decodePart(p);
  if (headerRaw === null || payloadRaw === null) return { ok: false, error: 'base64' };
  let header: unknown;
  try {
    header = JSON.parse(headerRaw);
  } catch {
    return { ok: false, error: 'headerJson' };
  }
  if (!isObject(header)) return { ok: false, error: 'headerJson' };
  if (header['enc'] !== undefined) return { ok: false, error: 'encrypted' };

  let payload: Record<string, unknown> | null = null;
  try {
    const v: unknown = JSON.parse(payloadRaw);
    if (isObject(v)) payload = v;
  } catch {
    /* JWS may carry any payload; show it as text */
  }

  const times: TimeClaim[] = [];
  for (const name of ['iat', 'nbf', 'exp'] as const) {
    const v = payload?.[name];
    if (typeof v === 'number' && Number.isFinite(v)) times.push({ name, date: new Date(v * 1000) });
  }
  const exp = times.find((x) => x.name === 'exp');
  const nbf = times.find((x) => x.name === 'nbf');
  const status = exp && exp.date.getTime() <= now ? 'expired' : nbf && nbf.date.getTime() > now ? 'notYet' : exp ? 'valid' : 'noExpiry';

  return {
    ok: true,
    value: {
      header,
      headerText: JSON.stringify(header, null, 2),
      payload,
      payloadText: payload ? JSON.stringify(payload, null, 2) : payloadRaw,
      signature: s,
      times,
      status,
    },
  };
}

/** Picks the most natural unit for "in 3 hours" / "2 days ago". */
export function relativeParts(ms: number): [number, Intl.RelativeTimeFormatUnit] {
  const abs = Math.abs(ms);
  const units: [number, Intl.RelativeTimeFormatUnit][] = [
    [365 * 24 * 3600e3, 'year'],
    [30 * 24 * 3600e3, 'month'],
    [24 * 3600e3, 'day'],
    [3600e3, 'hour'],
    [60e3, 'minute'],
  ];
  const round = (x: number) => Math.sign(x) * Math.round(Math.abs(x)) || 0;
  for (const [size, unit] of units) if (abs >= size) return [round(ms / size), unit];
  return [round(ms / 1000), 'second'];
}
