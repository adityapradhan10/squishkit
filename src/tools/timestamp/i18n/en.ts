import type { Widen } from '../../../i18n/types';

const en = {
  title: 'Unix timestamp converter',
  short: 'Epoch seconds or milliseconds to dates and back, in any time zone',
  description: 'Convert a Unix timestamp in seconds, milliseconds, microseconds or nanoseconds to a readable date in any time zone, or turn a date into a timestamp.',
  keywords: 'unix timestamp converter epoch time convert epoch to date date to timestamp milliseconds iso 8601 utc time zone posix',
  underTheHood:
    'The unit is guessed from the number’s size (you can set it). Dates in ISO 8601 or RFC 2822 form are read too. Time zones come from your browser’s time zone database, so daylight saving time is applied for the exact date.',
  input: 'Timestamp or date',
  inputHint: 'For example {examples}.',
  useNow: 'Use the current time',
  unit: 'Number is in',
  auto: 'Detect',
  seconds: 'Seconds',
  milliseconds: 'Milliseconds',
  microseconds: 'Microseconds',
  nanoseconds: 'Nanoseconds',
  zone: 'Time zone',
  isoUtc: 'ISO 8601 (UTC)',
  isoZone: 'ISO 8601 (time zone)',
  readable: 'Date and time',
  http: 'HTTP date (RFC 7231)',
  relative: 'From now',
  detected: {
    s: 'Read as seconds.',
    ms: 'Read as milliseconds.',
    us: 'Read as microseconds.',
    ns: 'Read as nanoseconds.',
  },
  invalid: 'Not a timestamp or a date this tool can read. Try ISO 8601, like 2024-12-04T15:30:00Z.',
  range: 'That’s outside the range of dates a browser can show (about 270,000 years either way).',
  empty: 'Type a timestamp or a date.',
} as const;

export type Messages = Widen<typeof en>;
export default en;
