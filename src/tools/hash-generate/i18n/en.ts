import type { Widen } from '../../../i18n/types';

const en = {
  title: 'Hash generator & checksum checker',
  short: 'MD5, SHA-1, SHA-256, SHA-512, SHA-3, BLAKE3, CRC32 and xxHash of text or any file',
  description: 'Get the MD5, SHA-1, SHA-2, SHA-3, BLAKE2, BLAKE3, RIPEMD-160, CRC32 or xxHash of text or of a file of any size, and check a download against the checksum its publisher gave.',
  keywords: 'hash generator md5 sha1 sha256 sha512 sha3 blake3 crc32 xxhash checksum verify file hash sha256sum md5sum keccak ripemd integrity',
  underTheHood: 'Uses hash-wasm (MIT), compiled to WebAssembly, in a background thread. Files are read 4 MB at a time and every chosen algorithm is fed the same pass, so even very large files never need to fit in memory. Text is hashed as UTF-8.',
  input: 'Text',
  placeholder: 'Type or paste text, or drop any file here…',
  fileHint: 'To hash a file, drop it anywhere on the page or use “Choose a file”. Files of any type and size work.',
  algorithms: 'Algorithms',
  format: 'Output',
  formats: { hex: 'hex (lowercase)', upper: 'HEX (uppercase)', base64: 'Base64' },
  compare: 'Compare with an expected hash (optional)',
  compareHint: 'Paste the checksum from the download page. Hex, Base64 or a line from a .sha256 file all work.',
  results: 'Hashes',
  match: 'Match: this is the {algos} you pasted.',
  noMatch: 'No match. The pasted hash isn’t any of the ones above.',
  noMatchLike: 'No match. A hash of that length is usually {algos}. Check that it is selected and that you picked the right file.',
  notAHash: 'That doesn’t look like a hash. Paste hex or Base64.',
  weakNote: 'MD5 and SHA-1 are broken for security, and CRC32 and xxHash were never meant for it. They are fine for spotting accidental corruption; use SHA-256 or newer for anything an attacker could tamper with.',
  removeFile: 'Hash text instead',
  empty: 'Type some text or drop a file to see its hashes.',
  pickOne: 'Choose at least one algorithm.',
  hashing: 'Hashing',
  hashingProgress: 'Hashing… {percent}%',
  cancelled: 'Stopped.',
  again: 'Hash again',
} as const;

export type Messages = Widen<typeof en>;
export default en;
