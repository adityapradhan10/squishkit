import type { Widen } from '../../../i18n/types';

const en = {
  title: 'Redact text',
  short: 'Hide emails, phone numbers, card numbers, IDs and names in text',
  description: 'Hide personal details in text before you share it: emails, phone numbers, card and bank numbers, ID numbers, IP addresses, links and any names or words you list.',
  keywords: 'redact text anonymize hide personal data pii mask email phone credit card iban ssn remove names censor',
  underTheHood:
    'Card numbers must pass the Luhn check and IBANs the mod-97 check, so random digits are left alone. ID numbers cover US SSN, UK National Insurance and India PAN and Aadhaar formats. Your words are matched ignoring case.',
  input: 'Text',
  placeholder: 'Paste the text to redact, or drop a file.',
  hide: 'Hide',
  kinds: {
    cards: 'Card numbers',
    ibans: 'Bank account numbers (IBAN)',
    ids: 'ID numbers (SSN, NI, PAN, Aadhaar)',
    emails: 'Email addresses',
    urls: 'Links',
    ips: 'IP addresses',
    phones: 'Phone numbers',
    custom: 'Your words',
  },
  terms: 'Also hide these words',
  termsHint: 'Names, places, project names… separated by commas.',
  style: 'Replace with',
  styleLabel: 'A label, like [EMAIL]',
  styleBlocks: 'Blocks ████',
  styleStars: 'Stars *****',
  total: '{count, plural, =0 {Nothing found to hide} one {# item hidden} other {# items hidden}}',
  check: 'Patterns can miss things written in unusual ways. Read the result before you share it.',
  empty: 'The redacted text appears here.',
} as const;

export type Messages = Widen<typeof en>;
export default en;
