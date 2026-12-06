import type { Widen } from '../../../i18n/types';

const en = {
  title: 'URL encode & decode',
  short: 'Percent-encode text for URLs, or decode %20-style text',
  description: 'Percent-encode text for a URL query or path, a whole URL or form data, or decode it back. Works with every language and emoji.',
  keywords: 'url encode decode percent encoding urlencode urldecode encodeURIComponent query string escape %20',
  underTheHood:
    'Text becomes UTF-8 bytes, and every byte that isn’t allowed in that part of a URL becomes %XX, following RFC 3986. Decoding shows where a broken % sequence starts.',
  mode: 'Mode',
  encode: 'Encode',
  decode: 'Decode',
  inputEncode: 'Text to encode',
  inputDecode: 'Text to decode',
  placeholder: 'Type or paste text.',
  exampleEncode: 'name=Zoë & friends/100% sure?',
  exampleDecode: 'name%3DZo%C3%AB%20%26%20friends%2F100%25%20sure%3F',
  scope: 'Encode as',
  component: 'Part of a URL',
  url: 'A whole URL',
  form: 'Form data',
  hints: {
    component: 'For a query value or path segment: also encodes / ? & = # and the like.',
    url: 'Keeps the characters that give a URL its structure (: / ? & = #).',
    form: 'Like part of a URL, but spaces become +, as in submitted HTML forms.',
  },
  invalid: 'Broken % sequence at character {position}.',
  empty: 'The result appears here.',
} as const;

export type Messages = Widen<typeof en>;
export default en;
