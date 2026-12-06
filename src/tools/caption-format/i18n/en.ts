import type { Widen } from '../../../i18n/types';

const en = {
  title: 'Caption formatter',
  short: 'Tidy hashtags and line breaks, and check each platform’s length limit',
  description: 'Format a social media caption: remove repeated hashtags, move them to the end, keep blank lines, and see how long the post is on X, Bluesky, Threads, Mastodon, Instagram and LinkedIn.',
  keywords: 'caption formatter character counter social media post length hashtags line breaks instagram x twitter bluesky threads linkedin mastodon limit',
  underTheHood:
    'Each platform counts its own way: X weighs Chinese, Japanese, Korean and emoji as 2 and every link as 23, Mastodon counts links as 23, and the rest count characters as you see them. Limits are for standard accounts, checked in December 2026.',
  input: 'Caption',
  placeholder: 'Paste or write your post.',
  format: 'Format',
  dedupeTags: 'Remove repeated hashtags',
  tagsToEnd: 'Move hashtags to the end',
  keepBlankLines: 'Keep blank lines in apps that remove them (adds an invisible character)',
  limits: 'Length on each platform',
  platform: 'Platform',
  length: 'Length',
  platforms: {
    x: 'X (free account)',
    bluesky: 'Bluesky',
    threads: 'Threads',
    mastodon: 'Mastodon (default server limit)',
    instagram: 'Instagram caption',
    linkedin: 'LinkedIn post',
  },
  fits: 'Fits',
  over: '{count, plural, one {# over} other {# over}}',
  tagsOver: 'More than {max} hashtags',
  fold: 'First {count} characters, shown before “more”:',
  limitsNote: 'Limits change. Paid X accounts and some Mastodon servers allow longer posts.',
  empty: 'Your formatted caption and its length on each platform appear here.',
} as const;

export type Messages = Widen<typeof en>;
export default en;
