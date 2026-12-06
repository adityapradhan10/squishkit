import type { Messages } from './en';

/** Machine-translated. */
export default {
  title: 'مقارنة النصوص (diff)',
  short: 'اعرف ما الذي تغيّر بين نصّين',
  description: 'الصق نسختين من نص لترى كل سطر أو كلمة أو حرف أُضيف أو حُذف أو تغيّر. نزّل النتيجة كملف تصحيح (patch).',
  keywords: 'diff مقارنة نص فروق تغييرات تدقيق patch',
  underTheHood:
    'تُستخرج الفروق باستخدام jsdiff وخوارزمية Myers. تُقارَن الأسطر المتغيّرة كلمةً بكلمة لإبراز ما تغيّر بالضبط. ويوقف حدٌّ زمني المقارنات الكبيرة جدًا قبل أن يتجمد التبويب.',
  original: 'الأصل',
  changed: 'المعدَّل',
  placeholderA: 'الصق النص الأصلي، أو أفلت ملفًا.',
  placeholderB: 'الصق النص المعدَّل، أو أفلت ملفًا ثانيًا.',
  exampleA: 'ملاحظات الاجتماع\nسنطلق يوم الجمعة.\nالميزانية: 1200\nالمسؤول: سام\n',
  exampleB: 'ملاحظات الاجتماع\nسنطلق يوم الاثنين.\nالميزانية: 1200\nالمسؤول: سام وبريا\nالمراجعة القادمة بعد أسبوعين.\n',
  differences: 'الفروق',
  compareBy: 'قارن حسب',
  lines: 'الأسطر',
  words: 'الكلمات',
  chars: 'الأحرف',
  ignoreWhitespace: 'تجاهل المسافات في بداية الأسطر ونهايتها',
  ignoreCase: 'تجاهل حالة الأحرف الكبيرة والصغيرة',
  empty: 'أضف النصين لمقارنتهما.',
  identical: 'النصّان متطابقان.',
  unitLines: '{sign}{count, plural, zero {# سطر} one {سطر واحد} two {سطران} few {# أسطر} many {# سطرًا} other {# سطر}}',
  unitWords: '{sign}{count, plural, zero {# كلمة} one {كلمة واحدة} two {كلمتان} few {# كلمات} many {# كلمة} other {# كلمة}}',
  unitChars: '{sign}{count, plural, zero {# حرف} one {حرف واحد} two {حرفان} few {# أحرف} many {# حرفًا} other {# حرف}}',
  folded: '{count, plural, one {سطر واحد بلا تغيير} two {سطران بلا تغيير} few {# أسطر بلا تغيير} other {# سطرًا بلا تغيير}}',
  downloadPatch: 'نزّل ملف التصحيح',
  srAdded: 'مُضاف: ',
  srRemoved: 'محذوف: ',
  tooBig: 'هذان النصّان مختلفان جدًا بحيث لا تمكن مقارنتهما بسرعة. جرّب المقارنة حسب الأسطر أو على أجزاء أصغر.',
} as const satisfies Messages;
