import type { Widen } from '../../../i18n/types';

const en = {
  title: '.gitignore generator',
  short: 'Build a .gitignore from GitHub’s official templates for your languages, frameworks, editors and OS',
  description: 'Pick the languages, frameworks, editors and operating systems you use and get one combined .gitignore, built from GitHub’s official template collection. Repeated patterns are removed, and you can add your own rules at the end.',
  keywords: 'gitignore generator create gitignore file gitignore template node python java unity visual studio code macos ds_store git ignore online',
  underTheHood: 'The templates are a copy of GitHub’s github/gitignore collection (CC0, public domain), bundled with this page, so nothing is fetched while you use it. The exact version is shown under the result. Each template keeps its own comments under a ### Name ### heading. With duplicates removed, a pattern that already appeared is skipped, unless a ! rule came between the two copies, because then the order matters and both are kept.',
  popular: 'Popular',
  search: 'Search templates',
  searchPlaceholder: 'Node, Python, Unity, vscode…',
  count: '{count, plural, =0 {No templates match} one {# template} other {# templates}}',
  templates: 'Templates',
  language: 'Language or framework',
  global: 'Editor, OS or tool',
  noMatch: 'Nothing matches. Try a shorter name or a language like “js” or “csharp”.',
  selected: '{count, plural, one {# selected} other {# selected}}',
  remove: 'Remove {name}',
  custom: 'Your own rules',
  customHint: 'Added at the end, after the templates. One pattern per line.',
  dedupe: 'Remove repeated patterns',
  empty: 'Pick at least one template or add your own rules.',
  made: '{count, plural, =0 {Your rules only} one {# template combined} other {# templates combined}}',
  removed: '{count, plural, one {# repeat removed} other {# repeats removed}}',
  rename: 'Some browsers save the download without the leading dot. If yours does, rename it to .gitignore.',
  source: 'Templates from github/gitignore, version {commit} of {date}',
  loadFailed: 'The templates couldn’t be loaded. Reload the page and try again.',
} as const;

export type Messages = Widen<typeof en>;
export default en;
