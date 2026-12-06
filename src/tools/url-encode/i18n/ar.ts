import type { Messages } from './en';

/** Machine-translated. */
export default {
  title: 'ترميز URL وفك ترميزه',
  short: 'رمّز النص بالنسبة المئوية للروابط، أو فك ترميز نص مثل %20',
  description: 'رمّز النص بالنسبة المئوية لاستعلام رابط أو مساره، أو لرابط كامل أو لبيانات نموذج، أو فك ترميزه. يعمل مع كل اللغات والرموز التعبيرية.',
  keywords: 'ترميز url فك ترميز الترميز بالنسبة المئوية urlencode urldecode encodeURIComponent %20',
  underTheHood: 'يتحول النص إلى بايتات UTF-8، وكل بايت غير مسموح به في ذلك الجزء من الرابط يصبح %XX وفق RFC 3986. عند فك الترميز يُعرض مكان بداية تسلسل % التالف.',
  mode: 'الوضع',
  encode: 'ترميز',
  decode: 'فك الترميز',
  inputEncode: 'النص المراد ترميزه',
  inputDecode: 'النص المراد فك ترميزه',
  placeholder: 'اكتب نصًا أو الصقه.',
  exampleEncode: 'name=Zoë & friends/100% sure?',
  exampleDecode: 'name%3DZo%C3%AB%20%26%20friends%2F100%25%20sure%3F',
  scope: 'الترميز كـ',
  component: 'جزء من رابط',
  url: 'رابط كامل',
  form: 'بيانات نموذج',
  hints: {
    component: 'لقيمة استعلام أو جزء من المسار: يرمّز أيضًا / ? & = # وما شابه.',
    url: 'يُبقي الأحرف التي تعطي الرابط بنيته (: / ? & = #).',
    form: 'مثل جزء من رابط، لكن المسافات تصبح +، كما في نماذج HTML المرسلة.',
  },
  invalid: 'تسلسل % تالف عند الحرف {position}.',
  empty: 'تظهر النتيجة هنا.',
} as const satisfies Messages;
