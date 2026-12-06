import type { Messages } from './en';

/** Machine-translated. */
export default {
  title: 'محوّل حالة الأحرف',
  short: 'UPPER وlower وTitle وSentence وcamelCase وsnake_case وغيرها',
  description: 'حوّل النص إلى أحرف كبيرة أو صغيرة أو حالة العنوان أو حالة الجملة، أو حوّل الأسماء إلى camelCase وPascalCase وsnake_case وkebab-case وأنماط برمجية أخرى.',
  keywords: 'تحويل حالة الأحرف أحرف كبيرة أحرف صغيرة uppercase lowercase title case camelcase snake case',
  underTheHood:
    'تُغيَّر الأحرف بقواعد يونيكود في متصفحك، لذا تعمل الأحرف ذات العلامات (ß تصبح SS). أما الكتابات التي ليس فيها أحرف كبيرة، مثل العربية والهندية والصينية، فتبقى كما هي.',
  input: 'النص',
  placeholder: 'اكتب نصًا أو الصقه، أو أفلت ملف ‎.txt.',
  example: 'the quick brown fox jumps over the lazy dog. it was a PDF tool, after all!\nuserAccountId\nXMLHttpRequest',
  style: 'النمط',
  styles: {
    upper: 'UPPER CASE (أحرف كبيرة)',
    lower: 'lower case (أحرف صغيرة)',
    title: 'Title Case (حالة العنوان)',
    sentence: 'Sentence case (حالة الجملة)',
    swap: 'sWAP cASE (عكس الحالة)',
  },
  proseHint: 'تبقى فواصل الأسطر والمسافات وعلامات الترقيم كما هي.',
  codeHint: 'يصبح كل سطر اسمًا واحدًا. تُحذف المسافات وعلامات الترقيم.',
  empty: 'يظهر النص المحوَّل هنا.',
} as const satisfies Messages;
