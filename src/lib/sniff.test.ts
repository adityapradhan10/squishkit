import { describe, expect, it } from 'vitest';
import { sniffBytes, sniffText } from './sniff';

const bytes = (...parts: (number[] | string)[]) =>
  new Uint8Array(parts.flatMap((p) => (typeof p === 'string' ? [...p].map((c) => c.charCodeAt(0)) : p)));

function ftyp(major: string, ...compat: string[]) {
  const size = 16 + compat.length * 4;
  return bytes([0, 0, 0, size], 'ftyp', major, [0, 0, 0, 0], ...compat);
}

describe('sniffBytes', () => {
  it.each([
    ['image/jpeg', bytes([0xff, 0xd8, 0xff, 0xe0])],
    ['image/png', bytes([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])],
    ['image/gif', bytes('GIF89a')],
    ['image/webp', bytes('RIFF', [1, 2, 3, 4], 'WEBPVP8 ')],
    ['image/avif', ftyp('avif', 'mif1', 'miaf')],
    ['image/avif', ftyp('mif1', 'avif')],
    ['image/heic', ftyp('heic', 'mif1')],
    ['image/bmp', bytes('BM', new Array(20).fill(0))],
    ['application/pdf', bytes('%PDF-1.7\n')],
    ['application/pdf', bytes('\n\n  junk %PDF-1.4')],
    ['application/zip', bytes([0x50, 0x4b, 0x03, 0x04])],
    ['image/svg+xml', bytes('<?xml version="1.0"?>\n<!-- c -->\n<svg xmlns="x">')],
    ['image/svg+xml', bytes('<svg viewBox="0 0 1 1"></svg>')],
    ['video/mp4', ftyp('isom', 'iso2', 'avc1', 'mp41')],
    ['video/mp4', ftyp('mp42', 'isom')],
    ['video/quicktime', ftyp('qt  ', 'qt  ')],
    ['video/quicktime', bytes([0, 0, 0, 8], 'wide')],
    ['video/webm', bytes([0x1a, 0x45, 0xdf, 0xa3, 0x9f, 0x42, 0x86, 0x81, 0x01, 0x42, 0x82, 0x84], 'webm')],
    ['video/x-matroska', bytes([0x1a, 0x45, 0xdf, 0xa3, 0xa3, 0x42, 0x86, 0x81, 0x01, 0x42, 0x82, 0x88], 'matroska')],
    ['audio/mp4', ftyp('M4A ', 'M4A ', 'mp42', 'isom')],
    ['audio/mp4', ftyp('M4B ', 'isom')],
    // Phones' voice recorders write M4A files that call themselves MP4.
    ['video/mp4', ftyp('mp42', 'isom', 'mp42')],
    ['audio/flac', bytes('fLaC', [0, 0, 0, 34])],
    ['audio/ogg', bytes('OggS', [0, 2])],
    ['audio/wav', bytes('RIFF', [1, 2, 3, 4], 'WAVEfmt ')],
    ['audio/wav', bytes('RF64', [255, 255, 255, 255], 'WAVEds64')],
    ['audio/mpeg', bytes('ID3', [4, 0, 0, 0, 0, 0, 10])],
  ] as const)('detects %s', (kind, b) => {
    expect(sniffBytes(b)).toBe(kind);
  });
  it('ignores the file name and returns null for unknown data', () => {
    expect(sniffBytes(bytes('hello world'))).toBeNull();
    expect(sniffBytes(new Uint8Array())).toBeNull();
    // A still-image ISO file is not a video.
    expect(sniffBytes(ftyp('mif1', 'miaf'))).toBeNull();
    // An EBML file that is neither WebM nor Matroska.
    expect(sniffBytes(bytes([0x1a, 0x45, 0xdf, 0xa3, 0x80]))).toBeNull();
  });
});

describe('sniffText', () => {
  it('spots JSON', () => {
    expect(sniffText(' {"a":1} ')).toEqual(['json', 'text']);
    expect(sniffText('[1,2')).toEqual(['text']);
  });
  it('spots a JWT', () => {
    const jwt =
      'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkpvaG4gRG9lIiwiaWF0IjoxNTE2MjM5MDIyfQ.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c';
    expect(sniffText(jwt)).toEqual(['jwt', 'text']);
    expect(sniffText('a.b.c')).toEqual(['text']);
  });
  it('always offers plain text', () => {
    expect(sniffText('नमस्ते दुनिया')).toEqual(['text']);
  });
});
