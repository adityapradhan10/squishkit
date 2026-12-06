import type { Widen } from '../../../i18n/types';

const en = {
  title: 'URL parser & query editor',
  short: 'Split a URL into its parts, decode it, and edit or clean its query parameters',
  description: 'Paste a link to see its scheme, host, port, path, query and fragment, decoded and readable (including international domain names). Edit, add, sort or remove query parameters, and strip tracking codes like utm_source and fbclid.',
  keywords: 'url parser url decoder query string editor parse url online remove utm parameters clean link fbclid punycode idn decode url parts',
  underTheHood: 'Parsing uses your browser’s own URL parser (the WHATWG URL standard), so it splits links the way browsers do. Internationalised domain names are decoded from punycode by our own RFC 3492 decoder, checked against what the browser encodes. Editing a parameter rewrites only that one; the rest of the link keeps its exact original spelling.',
  input: 'URL',
  empty: 'Paste a URL to see its parts.',
  invalid: 'This isn’t a URL the browser can read. Check the host name and the scheme (like https://).',
  assumed: 'No scheme given, so https:// is assumed.',
  valid: 'Valid URL',
  copyEncoded: 'Copy URL',
  copyReadable: 'Copy readable',
  defaultPort: '{port} (default)',
  parts: {
    title: 'Parts',
    scheme: 'Scheme',
    username: 'Username',
    password: 'Password',
    host: 'Host',
    punycode: 'Host (punycode)',
    port: 'Port',
    path: 'Path',
    query: 'Query',
    fragment: 'Fragment',
    origin: 'Origin',
  },
  paramCount: '{count, plural, =0 {No query parameters} one {# query parameter} other {# query parameters}}',
  removeTracking: '{count, plural, =0 {Remove trackers} other {Remove trackers (#)}}',
  sort: 'Sort A–Z',
  add: 'Add',
  nameN: 'Name {n}',
  valueN: 'Value {n}',
  removeN: 'Remove parameter {n}',
  tracker: 'Tracking code: it tells the site where you came from and usually isn’t needed.',
  editHint: 'Changes are written straight into the URL above. Only the parameters you change are re-encoded.',
} as const;

export type Messages = Widen<typeof en>;
export default en;
