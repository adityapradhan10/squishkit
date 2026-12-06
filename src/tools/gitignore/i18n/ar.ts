import type { Messages } from './en';

/** Machine-translated. */
export default {
  title: 'مولّد ملف ⁦.gitignore⁩',
  short: 'أنشئ ملف ⁦.gitignore⁩ من قوالب GitHub الرسمية للغاتك وأُطر عملك ومحرّراتك ونظام تشغيلك',
  description: 'اختر اللغات والأُطر والمحرّرات وأنظمة التشغيل التي تستخدمها، واحصل على ملف ⁦.gitignore⁩ واحد مدمج مبني من مجموعة قوالب GitHub الرسمية. تُحذف الأنماط المكرّرة، ويمكنك إضافة قواعدك الخاصة في النهاية.',
  keywords: 'مولد gitignore إنشاء ملف gitignore قالب gitignore node python java unity visual studio code macos ds_store تجاهل git أونلاين',
  underTheHood: 'القوالب نسخة من مجموعة ⁦github/gitignore⁩ من GitHub (CC0، ملكية عامة) مضمّنة في هذه الصفحة، فلا يُنزَّل شيء أثناء استخدامها. يظهر الإصدار الدقيق أسفل النتيجة. يحتفظ كل قالب بتعليقاته تحت عنوان ⁦### Name ###⁩. عند حذف التكرار يُتخطّى النمط الذي ظهر من قبل، إلا إذا جاءت قاعدة ⁦!⁩ بين النسختين، لأن الترتيب يصبح مهمًا عندها فتُحفظ النسختان.',
  popular: 'الأكثر استخدامًا',
  search: 'البحث في القوالب',
  searchPlaceholder: 'Node، Python، Unity، vscode…',
  count: '{count, plural, =0 {لا توجد قوالب مطابقة} zero {# قالب} one {قالب واحد} two {قالبان} few {# قوالب} many {# قالبًا} other {# قالب}}',
  templates: 'القوالب',
  language: 'لغة أو إطار عمل',
  global: 'محرّر أو نظام تشغيل أو أداة',
  noMatch: 'لا توجد نتائج. جرّب اسمًا أقصر أو لغة مثل «js» أو «csharp».',
  selected: '{count, plural, zero {# محدّد} one {واحد محدّد} two {اثنان محدّدان} few {# محدّدة} many {# محدّدًا} other {# محدّد}}',
  remove: 'إزالة ⁦{name}⁩',
  custom: 'قواعدك الخاصة',
  customHint: 'تُضاف في النهاية بعد القوالب. نمط واحد في كل سطر.',
  dedupe: 'حذف الأنماط المكرّرة',
  empty: 'اختر قالبًا واحدًا على الأقل أو أضف قواعدك الخاصة.',
  made: '{count, plural, =0 {قواعدك فقط} zero {دُمج # قالب} one {دُمج قالب واحد} two {دُمج قالبان} few {دُمجت # قوالب} many {دُمج # قالبًا} other {دُمج # قالب}}',
  removed: '{count, plural, zero {حُذف # تكرار} one {حُذف تكرار واحد} two {حُذف تكراران} few {حُذفت # تكرارات} many {حُذف # تكرارًا} other {حُذف # تكرار}}',
  rename: 'تحفظ بعض المتصفحات الملف المنزَّل دون النقطة في أوله. إن حدث ذلك، فأعد تسميته إلى \u2066.gitignore\u2069.',
  source: 'قوالب من ⁦github/gitignore⁩، الإصدار ⁦{commit}⁩ بتاريخ {date}',
  loadFailed: 'تعذّر تحميل القوالب. أعد تحميل الصفحة وحاول مرة أخرى.',
} as const satisfies Messages;
