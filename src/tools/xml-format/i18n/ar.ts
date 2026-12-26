import type { Messages } from './en';
/** Machine-translated. */
export default {
  title: 'تنسيق XML والتحقق منه',
  short: 'اضبط المسافات البادئة وتحقق من أخطاء الصياغة',
  description: 'تحقق من سلامة بنية XML ونسّق العناصر المتداخلة مع الحفاظ على النص المختلط بالوسوم.',
  keywords: 'XML تنسيق تحقق مسافات بادئة',
  underTheHood:
    'يتحقق المتصفح من XML محليًا. يضيف المنسق مسافتين لكل مستوى ويحافظ على العناصر التي تحتوي على نص أو CDATA أو xml:space. لا يتحقق من المخططات ولا يعالج DTD.',
  placeholder: 'ألصق XML أو افتح ملف XML.',
  empty: 'سيظهر XML المنسق هنا.',
  valid: 'بنية XML سليمة',
  invalid: 'صياغة XML غير سليمة. تحقق من وسوم الإغلاق وعلامات الاقتباس وأحرف الإفلات.',
  doctype: 'المستندات التي تتضمن تصريح DOCTYPE غير مدعومة.',
  limit: 'المستند كبير جدًا أو يحتوي على مستويات متداخلة كثيرة.',
  input: 'XML',
} as const satisfies Messages;
