import { describe, expect, it } from 'vitest';
import { hashChunks, hashText } from './hasher';
import { algoIds, algosOfLength, matches, parseExpected, toBase64, toHex } from './logic';

const hex = async (text: string) => Object.fromEntries(Object.entries(await hashText(algoIds, text)).map(([k, v]) => [k, toHex(v)]));

describe('known answers', () => {
  it('matches published test vectors for "abc"', async () => {
    const h = await hex('abc');
    expect(h.md5).toBe('900150983cd24fb0d6963f7d28e17f72');
    expect(h.sha1).toBe('a9993e364706816aba3e25717850c26c9cd0d89d');
    expect(h.sha224).toBe('23097d223405d8228642a477bda255b32aadbce4bda0b3f7e36c9da7');
    expect(h.sha256).toBe('ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
    expect(h.sha512).toBe('ddaf35a193617abacc417349ae20413112e6fa4e89a97ea20a9eeee64b55d39a2192992a274fc1a836ba3c23a3feebbd454d4423643ce80e2a9ac94fa54ca49f');
    expect(h['sha3-256']).toBe('3a985da74fe225b2045c172d6bd390bd855f086e3e9d525b46bfe24511431532');
    expect(h['keccak-256']).toBe('4e03657aea45a94fc7d47ba826c8d667c0d1e6e33a64a036ec44f58fa12d6c45');
    expect(h.blake3).toBe('6437b3ac38465133ffb63b75273a8db548c558465d79db03fd359c6cd5bd9d85');
    expect(h.ripemd160).toBe('8eb208f7e05d987a9b044a8e98c6b087f15a0bfc');
    expect(h.crc32).toBe('352441c2');
    expect(h.crc32c).toBe('364b3fb7');
  });
  it('hashes empty input and non-Latin text as UTF-8', async () => {
    expect((await hex('')).sha256).toBe('e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855');
    expect((await hex('नमस्ते')).md5).toBe('16e2d966d4ab046e2442bc008b4da566');
  });
  it('gives the same result fed in chunks', async () => {
    const data = new TextEncoder().encode('The quick brown fox jumps over the lazy dog');
    const whole = await hashChunks(['sha256', 'xxh64'], [data]);
    let seen = 0;
    const parts = await hashChunks(['sha256', 'xxh64'], [data.slice(0, 5), data.slice(5, 20), data.slice(20)], (n) => (seen = n));
    expect(toHex(parts.sha256!)).toBe(toHex(whole.sha256!));
    expect(toHex(parts.xxh64!)).toBe(toHex(whole.xxh64!));
    expect(seen).toBe(data.length);
  });
});

describe('compare', () => {
  it('reads hex, Base64 and checksum-file lines', async () => {
    const d = await hashText(['md5', 'sha256'], 'abc');
    expect(matches(d, parseExpected('900150983CD24FB0D6963F7D28E17F72')!)).toEqual(['md5']);
    expect(matches(d, parseExpected('ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad  file.txt')!)).toEqual(['sha256']);
    expect(matches(d, parseExpected('90:01:50:98:3c:d2:4f:b0:d6:96:3f:7d:28:e1:7f:72')!)).toEqual(['md5']);
    expect(matches(d, parseExpected(toBase64(d.sha256!))!)).toEqual(['sha256']);
    expect(matches(d, parseExpected('00'.repeat(32))!)).toEqual([]);
    expect(parseExpected('not a hash!')).toBeNull();
    expect(parseExpected('')).toBeNull();
    expect(algosOfLength(32)).toContain('sha256');
  });
});
