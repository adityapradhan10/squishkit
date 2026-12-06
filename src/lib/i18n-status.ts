import status from '../i18n/review-status.json';
import type { Locale } from '../i18n/locales';

/** True when any of the given translation files (repo-relative, e.g. `src/i18n/messages/hi.ts`) is unreviewed. */
export function hasMachineText(lang: Locale, files: readonly string[]): boolean {
  if (lang === 'en') return false;
  const reviewed = new Set<string>((status.reviewed as Record<string, string[]>)[lang] ?? []);
  return files.some((f) => !reviewed.has(f));
}
