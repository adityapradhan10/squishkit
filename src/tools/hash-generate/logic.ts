/**
 * Hash algorithms and the pure helpers around them (formatting, comparing). The hashing itself is
 * in `hasher.ts`, which pulls in the WebAssembly and only runs inside the worker.
 */

/** Ids are stable (they are saved and put in links); names are what people search for. */
export const algorithms = {
  md5: { name: 'MD5', bits: 128 },
  sha1: { name: 'SHA-1', bits: 160 },
  sha224: { name: 'SHA-224', bits: 224 },
  sha256: { name: 'SHA-256', bits: 256 },
  sha384: { name: 'SHA-384', bits: 384 },
  sha512: { name: 'SHA-512', bits: 512 },
  'sha3-256': { name: 'SHA3-256', bits: 256 },
  'sha3-512': { name: 'SHA3-512', bits: 512 },
  'keccak-256': { name: 'Keccak-256', bits: 256 },
  'blake2b-512': { name: 'BLAKE2b-512', bits: 512 },
  'blake2s-256': { name: 'BLAKE2s-256', bits: 256 },
  blake3: { name: 'BLAKE3', bits: 256 },
  ripemd160: { name: 'RIPEMD-160', bits: 160 },
  crc32: { name: 'CRC-32', bits: 32 },
  crc32c: { name: 'CRC-32C', bits: 32 },
  xxh64: { name: 'xxHash64', bits: 64 },
  xxh3: { name: 'XXH3-64', bits: 64 },
  xxh128: { name: 'XXH3-128', bits: 128 },
} as const satisfies Record<string, { name: string; bits: number }>;

export type Algo = keyof typeof algorithms;
export const algoIds = Object.keys(algorithms) as Algo[];
export const defaultAlgos: readonly Algo[] = ['md5', 'sha1', 'sha256', 'sha512'];
/** Broken for security (collisions found); still fine as checksums. */
export const weak: ReadonlySet<Algo> = new Set(['md5', 'sha1']);
/** Fast checksums, not cryptographic at all. */
export const checksums: ReadonlySet<Algo> = new Set(['crc32', 'crc32c', 'xxh64', 'xxh3', 'xxh128']);

export type Digests = Partial<Record<Algo, Uint8Array>>;

export const toHex = (b: Uint8Array, upper = false) => {
  let s = '';
  for (const x of b) s += x.toString(16).padStart(2, '0');
  return upper ? s.toUpperCase() : s;
};
export const toBase64 = (b: Uint8Array) => {
  let s = '';
  for (const x of b) s += String.fromCharCode(x);
  return btoa(s);
};

/**
 * Reads a hash someone pasted: hex (any case, spaces or colons allowed), Base64, or the first
 * field of a `sha256sum`-style line ("<hash>  file.zip"). Returns the bytes, or null.
 */
export function parseExpected(input: string): Uint8Array | null {
  const first = input.trim().split(/\s{2,}|\s\*|\t/)[0]?.trim() ?? '';
  const hex = first.replace(/[\s:]/g, '');
  if (/^[0-9a-f]+$/i.test(hex) && hex.length % 2 === 0 && hex.length >= 8) {
    const out = new Uint8Array(hex.length / 2);
    for (let i = 0; i < out.length; i++) out[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
    return out;
  }
  if (/^[A-Za-z0-9+/_-]+={0,2}$/.test(first) && first.length >= 8) {
    try {
      const bin = atob(first.replace(/-/g, '+').replace(/_/g, '/'));
      return Uint8Array.from(bin, (c) => c.charCodeAt(0));
    } catch {
      return null;
    }
  }
  return null;
}

const equal = (a: Uint8Array, b: Uint8Array) => a.length === b.length && a.every((x, i) => x === b[i]);

/** Which of the computed digests equal the expected one. */
export function matches(digests: Digests, expected: Uint8Array): Algo[] {
  return (Object.entries(digests) as [Algo, Uint8Array][]).filter(([, d]) => equal(d, expected)).map(([a]) => a);
}

/** Algorithms whose digest has this many bytes (to say "looks like SHA-256" when nothing matched). */
export const algosOfLength = (bytes: number) => algoIds.filter((a) => algorithms[a].bits / 8 === bytes);
