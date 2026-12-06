import type { Locale } from '../i18n/locales';
import type { Kind } from './tool';

/** Shape of `/search/<lang>.json`, read by the sidebar search and the drop sheet. */
export interface SearchItem {
  readonly id: string;
  readonly title: string;
  readonly short: string;
  /** Localized + English title and keywords, lowercased, for matching. */
  readonly hay: string;
  readonly category: string;
  readonly categoryName: string;
  readonly href: string;
  readonly accepts: readonly Kind[];
}

export interface SearchIndex {
  readonly lang: Locale;
  readonly tools: readonly SearchItem[];
}
