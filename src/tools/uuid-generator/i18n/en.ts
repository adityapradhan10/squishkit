import type { Widen } from '../../../i18n/types';

const en = {
  title: 'UUID & ULID generator',
  short: 'Random UUID v4, time-ordered UUID v7 and ULID',
  description: 'Generate random UUIDs (v4), time-ordered UUIDs (v7) or ULIDs in bulk, then copy or download them.',
  keywords: 'uuid guid ulid unique id identifier random v4 v7 generate',
  underTheHood:
    'IDs are built from your browser’s cryptographic random number generator (crypto.getRandomValues). UUID v7 and ULID follow RFC 9562 and the ULID spec, and stay in order when several are made in the same millisecond.',
  kind: 'Type',
  uuid4: 'UUID v4 (random)',
  uuid7: 'UUID v7 (time-ordered)',
  uuid4Hint: '122 random bits. The usual choice when order doesn’t matter.',
  uuid7Hint: 'Starts with the current time, so new IDs sort after old ones. Good for database keys.',
  ulidHint: '26 characters, time first, no hyphens. Sorts by creation time.',
  upper: 'Uppercase',
  hyphens: 'Include hyphens',
} as const;

export type Messages = Widen<typeof en>;
export default en;
