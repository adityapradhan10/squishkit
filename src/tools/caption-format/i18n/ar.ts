import type { Messages } from './en';

/** Machine-translated. */
export default {
  title: 'منسّق التعليقات',
  short: 'رتّب الوسوم وفواصل الأسطر، وتحقق من حد الطول في كل منصة',
  description: 'نسّق تعليق منشور على وسائل التواصل: احذف الوسوم المكررة، وانقلها إلى النهاية، وأبقِ الأسطر الفارغة، واعرف طول المنشور على X وBluesky وThreads وMastodon وInstagram وLinkedIn.',
  keywords: 'منسق التعليقات عداد الأحرف وسائل التواصل طول المنشور وسوم فواصل الأسطر انستغرام x تويتر',
  underTheHood:
    'كل منصة تعدّ بطريقتها: يعدّ X الصينية واليابانية والكورية والرموز التعبيرية بـ2 وكل رابط بـ23، ويعدّ Mastodon الروابط بـ23، وتعدّ البقية الأحرف كما تراها. الحدود للحسابات العادية، وقد فُحصت في ديسمبر 2026.',
  input: 'التعليق',
  placeholder: 'الصق منشورك أو اكتبه.',
  format: 'التنسيق',
  dedupeTags: 'حذف الوسوم المكررة',
  tagsToEnd: 'نقل الوسوم إلى النهاية',
  keepBlankLines: 'إبقاء الأسطر الفارغة في التطبيقات التي تحذفها (يضيف حرفًا غير مرئي)',
  limits: 'الطول على كل منصة',
  platform: 'المنصة',
  length: 'الطول',
  platforms: {
    x: 'X (حساب مجاني)',
    bluesky: 'Bluesky',
    threads: 'Threads',
    mastodon: 'Mastodon (الحد الافتراضي للخادم)',
    instagram: 'تعليق Instagram',
    linkedin: 'منشور LinkedIn',
  },
  fits: 'ضمن الحد',
  over: 'زيادة {count}',
  tagsOver: 'أكثر من {max} وسمًا',
  fold: 'أول {count} حرفًا، تظهر قبل «المزيد»:',
  limitsNote: 'الحدود تتغير. تسمح حسابات X المدفوعة وبعض خوادم Mastodon بمنشورات أطول.',
  empty: 'يظهر هنا تعليقك المنسّق وطوله على كل منصة.',
} as const satisfies Messages;
