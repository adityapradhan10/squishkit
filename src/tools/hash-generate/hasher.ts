/** The hashing itself, with hash-wasm (MIT). Imported only by the worker and tests. */
import {
  createBLAKE2b,
  createBLAKE2s,
  createBLAKE3,
  createCRC32,
  createKeccak,
  createMD5,
  createRIPEMD160,
  createSHA1,
  createSHA224,
  createSHA256,
  createSHA3,
  createSHA384,
  createSHA512,
  createXXHash128,
  createXXHash3,
  createXXHash64,
  type IHasher,
} from 'hash-wasm';
import type { Algo, Digests } from './logic';

const make: Record<Algo, () => Promise<IHasher>> = {
  md5: () => createMD5(),
  sha1: () => createSHA1(),
  sha224: () => createSHA224(),
  sha256: () => createSHA256(),
  sha384: () => createSHA384(),
  sha512: () => createSHA512(),
  'sha3-256': () => createSHA3(256),
  'sha3-512': () => createSHA3(512),
  'keccak-256': () => createKeccak(256),
  'blake2b-512': () => createBLAKE2b(512),
  'blake2s-256': () => createBLAKE2s(256),
  blake3: () => createBLAKE3(256),
  ripemd160: () => createRIPEMD160(),
  crc32: () => createCRC32(),
  crc32c: () => createCRC32(0x82f63b78),
  xxh64: () => createXXHash64(),
  xxh3: () => createXXHash3(),
  xxh128: () => createXXHash128(),
};

/** Feeds every chunk to every chosen algorithm. `onBytes` gets the running byte count. */
export async function hashChunks(algos: readonly Algo[], chunks: AsyncIterable<Uint8Array> | Iterable<Uint8Array>, onBytes?: (n: number) => void): Promise<Digests> {
  const hashers = await Promise.all(algos.map(async (a) => [a, await make[a]()] as const));
  for (const [, h] of hashers) h.init();
  let n = 0;
  for await (const chunk of chunks) {
    for (const [, h] of hashers) h.update(chunk);
    n += chunk.length;
    onBytes?.(n);
  }
  return Object.fromEntries(hashers.map(([a, h]) => [a, h.digest('binary')]));
}

export const hashText = (algos: readonly Algo[], text: string) => hashChunks(algos, [new TextEncoder().encode(text)]);
