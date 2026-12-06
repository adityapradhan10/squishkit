import { formatMessage, type Vars } from './format';
import { localeMeta, type Locale } from './locales';
import { ar } from './messages/ar';
import { en } from './messages/en';
import { es } from './messages/es';
import { hi } from './messages/hi';
import { zh } from './messages/zh';
import type { Widen } from './types';

export type CoreMessages = Widen<typeof en>;

const catalogs: Record<Locale, CoreMessages> = { en, hi, es, ar, zh };

/** Core UI strings for a locale (server side; islands receive only the slice they need). */
export function core(lang: Locale): CoreMessages {
  return catalogs[lang];
}

/** Bound formatter: `fmt(lang)(message, vars)`. */
export function fmt(lang: Locale) {
  const tag = localeMeta[lang].intl;
  return (message: string, vars?: Vars) => formatMessage(tag, message, vars);
}

export { formatMessage, localeMeta };
export type { Locale, Vars };
