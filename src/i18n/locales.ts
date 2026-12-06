/** Supported locales. `en` is the source language; every other locale must satisfy its shape. */
export const locales = ['en', 'hi', 'es', 'ar', 'zh'] as const;
export type Locale = (typeof locales)[number];
export const defaultLocale: Locale = 'en';

export interface LocaleMeta {
  /** Name of the language in that language. */
  readonly name: string;
  readonly dir: 'ltr' | 'rtl';
  /** BCP 47 tag for the `lang` and `hreflang` attributes. */
  readonly tag: string;
  /**
   * Locale for every `Intl` call. It pins anything engines disagree on: Safari writes Arabic
   * numbers with Arabic-Indic digits by default while Node, Chrome and Firefox use Western ones,
   * and pages are rendered in Node, so an unpinned default would differ after hydration.
   */
  readonly intl: string;
  /** Locale for Open Graph previews, in the form social networks accept (language_TERRITORY). */
  readonly og: string;
}

export const localeMeta: Record<Locale, LocaleMeta> = {
  en: { name: 'English', dir: 'ltr', tag: 'en', intl: 'en', og: 'en_US' },
  hi: { name: 'हिन्दी', dir: 'ltr', tag: 'hi', intl: 'hi', og: 'hi_IN' },
  es: { name: 'Español', dir: 'ltr', tag: 'es', intl: 'es', og: 'es_ES' },
  ar: { name: 'العربية', dir: 'rtl', tag: 'ar', intl: 'ar-u-nu-latn', og: 'ar_AR' },
  zh: { name: '简体中文', dir: 'ltr', tag: 'zh-Hans', intl: 'zh-Hans', og: 'zh_CN' },
};

export function isLocale(value: string | undefined): value is Locale {
  return value !== undefined && (locales as readonly string[]).includes(value);
}

/** `getStaticPaths` helper: one entry per locale. */
export function localePaths() {
  return locales.map((lang) => ({ params: { lang } }));
}
