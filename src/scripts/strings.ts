import type { CoreMessages } from '../i18n';
import type { Locale } from '../i18n/locales';
import type { SearchIndex } from '../lib/search-index';

/** Core strings the page scripts need, serialized once into `#sk-strings` by the Base layout. */
export interface PageStrings {
  lang: Locale;
  tag: string;
  nav: CoreMessages['nav'];
  drop: CoreMessages['drop'];
  close: string;
  favorite: string;
  favorited: string;
}

let cached: PageStrings | null = null;
export function strings(): PageStrings {
  if (cached) return cached;
  const el = document.getElementById('sk-strings');
  cached = JSON.parse(el?.dataset['json'] ?? '{}') as PageStrings;
  return cached;
}

let index: Promise<SearchIndex> | null = null;
/** Same-origin GET of the prebuilt search index, once per page. */
export function loadIndex() {
  index ??= fetch(`/search/${strings().lang}.json`).then((r) => r.json() as Promise<SearchIndex>);
  return index;
}

export function isMac() {
  const p = (navigator as Navigator & { userAgentData?: { platform?: string } }).userAgentData?.platform ?? navigator.platform;
  return /mac|iphone|ipad/i.test(p);
}
