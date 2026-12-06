/**
 * The sentence, from cronstrue in the page language. cronstrue has no Hindi yet, so Hindi pages
 * get English (and say so). Locale files are loaded only when needed.
 */
import cronstrue from 'cronstrue';

const loaders: Record<string, () => Promise<unknown>> = {
  es: () => import('cronstrue/locales/es'),
  ar: () => import('cronstrue/locales/ar'),
  zh: () => import('cronstrue/locales/zh_CN'),
};
const codes: Record<string, string> = { es: 'es', ar: 'ar', zh: 'zh_CN' };

export const describes = (lang: string) => lang === 'en' || lang in loaders;

export async function loadLocale(lang: string): Promise<void> {
  await loaders[lang]?.();
}

export function describe(expr: string, lang: string, use24: boolean): string {
  return cronstrue.toString(expr, { locale: codes[lang] ?? 'en', use24HourTimeFormat: use24, throwExceptionOnParseError: true, verbose: false });
}
