import type { Widen } from '../../../i18n/types';

const en = {
  title: 'Passphrase generator',
  short: 'Random multi-word passphrases (diceware) that are strong and easy to type',
  description: 'Make diceware-style passphrases from random English words: long, strong and far easier to remember and type than a jumble of symbols.',
  keywords: 'passphrase generator diceware random words memorable password xkcd correct horse battery staple eff wordlist',
  underTheHood: 'Words are drawn with your browser’s cryptographic random generator from the EFF Large Wordlist (7,776 words, CC BY 3.0 US, by the Electronic Frontier Foundation), so each word adds about 12.9 bits. Strength assumes an attacker knows the list and your settings; it comes only from the random choices. The list is English only for now. Nothing is stored or sent.',
  words: 'Number of words',
  wordsHint: '3 to 20. Six words is a strong default.',
  separator: 'Between words',
  separators: { space: 'Space', hyphen: 'Hyphen (-)', dot: 'Dot (.)', underscore: 'Underscore (_)', none: 'Nothing' },
  extras: 'Extras',
  capitalize: 'Capitalize each word',
  addDigit: 'Add a digit to one word (for sites that demand one)',
  results: 'Passphrases',
  strength: '{strength} · about {bits} bits each',
  strengths: { weak: 'Weak', fair: 'Fair', strong: 'Strong', veryStrong: 'Very strong' },
} as const;

export type Messages = Widen<typeof en>;
export default en;
