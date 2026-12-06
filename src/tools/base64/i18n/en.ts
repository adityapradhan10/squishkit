import type { Widen } from '../../../i18n/types';

const en = {
  title: 'Base64 encode & decode',
  short: 'Text or files to Base64 and back, standard or URL-safe',
  description: 'Encode text or any file to Base64 (or a data: URL), or decode Base64 back to text or a downloadable file. URL-safe Base64 and missing padding are handled.',
  keywords: 'base64 encode decode base64url data url uri convert file to base64 image to base64 atob btoa',
  underTheHood:
    'Text is encoded as UTF-8, so every language works. Files are read as raw bytes. Decoding accepts both alphabets, line breaks and missing “=” padding, and recognises common file types by their first bytes.',
  mode: 'Mode',
  encode: 'Encode',
  decode: 'Decode',
  options: 'Options',
  inputEncode: 'Text to encode',
  inputDecode: 'Base64 to decode',
  placeholderEncode: 'Type or paste text, or drop any file.',
  placeholderDecode: 'Paste Base64 or a data: URL.',
  urlSafe: 'URL-safe (- and _ instead of + and /, no padding)',
  wrap: 'Break lines every 76 characters',
  dataUrl: 'As a data: URL',
  fileHint: 'To encode a file, drop it anywhere on the page or choose it above.',
  removeFile: 'Remove file',
  invalid: 'This isn’t valid Base64 (problem at character {position}).',
  binary: 'Binary data: {type}, {size}',
  unknownType: 'unknown type',
  previewAlt: 'Decoded image',
  empty: 'The result appears here.',
} as const;

export type Messages = Widen<typeof en>;
export default en;
