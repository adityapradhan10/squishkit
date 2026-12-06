import { core, type CoreMessages } from '../i18n';
import { localeMeta, type Locale } from '../i18n/locales';

/** The slice of core strings every shell needs. Serialized into each tool island's props. */
export interface ShellStrings {
  readonly tag: string;
  readonly dir: 'ltr' | 'rtl';
  readonly common: CoreMessages['common'];
  readonly file: CoreMessages['file'];
  readonly text: CoreMessages['text'];
  readonly generator: CoreMessages['generator'];
  readonly calculator: CoreMessages['calculator'];
  readonly sendTo: string;
}

export function shellStrings(lang: Locale): ShellStrings {
  const m = core(lang);
  const { intl: tag, dir } = localeMeta[lang];
  return { tag, dir, common: m.common, file: m.file, text: m.text, generator: m.generator, calculator: m.calculator, sendTo: m.tool.sendTo };
}
