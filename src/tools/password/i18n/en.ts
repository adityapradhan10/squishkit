import type { Widen } from '../../../i18n/types';

const en = {
  title: 'Password generator',
  short: 'Strong random passwords with the characters you choose, and their strength in bits',
  description: 'Make strong random passwords of any length from lowercase, uppercase, digits and symbols, leave out look-alike or forbidden characters, and see how strong they are.',
  keywords: 'password generator random password strong password secure password generator symbols numbers length entropy',
  underTheHood: 'Every character is drawn with your browser’s cryptographic random generator (crypto.getRandomValues), with rejection sampling so no character is favoured. “At least one from each set” redraws the whole password until it fits, so valid passwords stay equally likely. Nothing is stored or sent; close the tab and they are gone.',
  length: 'Length',
  lengthHint: '4 to 128 characters. 16 or more is a good default.',
  characters: 'Characters',
  sets: { lower: 'Lowercase (a–z)', upper: 'Uppercase (A–Z)', digits: 'Digits (0–9)', symbols: 'Symbols (!@#$…)' },
  rules: 'Rules',
  requireEach: 'At least one from each chosen set',
  avoidLookAlikes: 'Avoid look-alikes (I l 1 | O 0 o and quotes)',
  exclude: 'Never use these characters',
  excludeHint: 'For sites that reject some symbols. Type them with no spaces, e.g. <>"\'',
  results: 'Passwords',
  strength: '{strength} · about {bits} bits each',
  strengths: { weak: 'Weak', fair: 'Fair', strong: 'Strong', veryStrong: 'Very strong' },
  noChars: 'No characters left to choose from. Turn on a set or exclude fewer characters.',
} as const;

export type Messages = Widen<typeof en>;
export default en;
