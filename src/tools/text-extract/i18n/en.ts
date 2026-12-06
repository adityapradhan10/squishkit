import type { Widen } from '../../../i18n/types';

const en = {
  title: 'Extract emails, links & more',
  short: 'Pull emails, URLs, phone numbers, numbers, hashtags and @mentions from text',
  description: 'Paste any text to list the email addresses, links, phone numbers, numbers, hashtags or @mentions in it, without duplicates if you like.',
  keywords: 'extract emails extract urls links phone numbers hashtags mentions numbers from text email extractor scraper list',
  underTheHood:
    'Simple, documented patterns run as you type. Phone numbers need 7 to 15 digits and dates are skipped; numbers are listed exactly as written, in any digits.',
  input: 'Text',
  placeholder: 'Paste text, HTML or a CSV, or drop a file.',
  options: 'Options',
  unique: 'Remove duplicates',
  sort: 'Sort A → Z',
  find: 'Find',
  kinds: {
    emails: 'Emails',
    urls: 'Links',
    phones: 'Phone numbers',
    numbers: 'Numbers',
    hashtags: 'Hashtags',
    mentions: '@mentions',
  },
  found: '{count, plural, =0 {None found} one {# found} other {# found}}',
  empty: 'What’s found appears here.',
} as const;

export type Messages = Widen<typeof en>;
export default en;
