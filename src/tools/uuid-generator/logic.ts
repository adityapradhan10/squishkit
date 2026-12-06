/**
 * UUID v4, UUID v7 (RFC 9562) and ULID. Pure: randomness and time are injected so tests are exact.
 * All randomness comes from crypto.getRandomValues in the browser.
 */
export type IdKind = 'uuid4' | 'uuid7' | 'ulid';

export interface Source {
  now(): number;
  random(bytes: number): Uint8Array;
}

export const cryptoSource: Source = {
  now: () => Date.now(),
  random: (n) => crypto.getRandomValues(new Uint8Array(n)),
};

const hex = (b: Uint8Array) => Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('');

function formatUuid(b: Uint8Array) {
  const h = hex(b);
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}

export function uuid4(src: Source): string {
  const b = src.random(16);
  b[6] = (b[6]! & 0x0f) | 0x40;
  b[8] = (b[8]! & 0x3f) | 0x80;
  return formatUuid(b);
}

function writeTime48(b: Uint8Array, ms: number) {
  // 48-bit big-endian milliseconds; split to stay within safe integer bit ops.
  const hi = Math.floor(ms / 2 ** 32);
  const lo = ms >>> 0;
  b[0] = (hi >>> 8) & 0xff;
  b[1] = hi & 0xff;
  b[2] = (lo >>> 24) & 0xff;
  b[3] = (lo >>> 16) & 0xff;
  b[4] = (lo >>> 8) & 0xff;
  b[5] = lo & 0xff;
}

/**
 * Monotonic generators: within one millisecond, UUID v7 uses a 12-bit counter in rand_a
 * (RFC 9562 §6.2 method 1, seeded randomly with headroom) and ULID increments its randomness.
 * If the counter overflows, the timestamp is advanced by 1 ms, as the RFC allows.
 */
export function createUuid7(src: Source) {
  let lastMs = -1;
  let counter = 0;
  return (): string => {
    let ms = src.now();
    if (ms <= lastMs) {
      ms = lastMs;
      counter++;
      if (counter > 0xfff) {
        ms++;
        counter = src.random(1)[0]! & 0x7f;
      }
    } else {
      const r = src.random(2);
      counter = ((r[0]! << 8) | r[1]!) & 0x7ff; // top bit clear: room to count up
    }
    lastMs = ms;
    const b = src.random(16);
    writeTime48(b, ms);
    b[6] = 0x70 | ((counter >>> 8) & 0x0f);
    b[7] = counter & 0xff;
    b[8] = (b[8]! & 0x3f) | 0x80;
    return formatUuid(b);
  };
}

const CROCKFORD = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';

function encodeTime(ms: number) {
  let out = '';
  for (let i = 0; i < 10; i++) {
    out = CROCKFORD[ms % 32]! + out;
    ms = Math.floor(ms / 32);
  }
  return out;
}

/** 80 random bits as 16 Crockford base32 digits (each digit 5 bits). */
function encodeRandom(digits: number[]) {
  return digits.map((d) => CROCKFORD[d]!).join('');
}

export function createUlid(src: Source) {
  let lastMs = -1;
  let last: number[] = [];
  return (): string => {
    let ms = src.now();
    // A clock that steps back (NTP, a manual change) keeps the last time, so order holds.
    if (ms <= lastMs) {
      ms = lastMs;
      // increment the 80-bit random part by one (base 32, carry left)
      const next = [...last];
      let i = next.length - 1;
      while (i >= 0 && next[i] === 31) next[i--] = 0;
      if (i < 0) {
        // 2^80 ids in one millisecond: move to the next one, as UUID v7 does.
        ms++;
        last = Array.from(src.random(16), (x) => x & 31);
      } else {
        next[i]!++;
        last = next;
      }
    } else {
      last = Array.from(src.random(16), (x) => x & 31);
    }
    lastMs = ms;
    return encodeTime(ms) + encodeRandom(last);
  };
}

export interface Options {
  kind: IdKind;
  upper: boolean;
  hyphens: boolean;
}

export function generateIds(count: number, opts: Options, src: Source = cryptoSource): string[] {
  const next = opts.kind === 'uuid4' ? () => uuid4(src) : opts.kind === 'uuid7' ? createUuid7(src) : createUlid(src);
  const out: string[] = [];
  for (let i = 0; i < count; i++) {
    let id = next();
    if (opts.kind !== 'ulid') {
      if (!opts.hyphens) id = id.replace(/-/g, '');
      if (opts.upper) id = id.toUpperCase();
    }
    out.push(id);
  }
  return out;
}

/** Reads the millisecond timestamp back out of a UUID v7 or ULID (for tests and display). */
export function timestampOf(id: string): number | null {
  if (/^[0-9A-HJKMNP-TV-Z]{26}$/i.test(id)) {
    let ms = 0;
    for (const c of id.slice(0, 10).toUpperCase()) ms = ms * 32 + CROCKFORD.indexOf(c);
    return ms;
  }
  const h = id.replace(/-/g, '');
  if (/^[0-9a-f]{32}$/i.test(h) && h[12] === '7') return parseInt(h.slice(0, 12), 16);
  return null;
}
