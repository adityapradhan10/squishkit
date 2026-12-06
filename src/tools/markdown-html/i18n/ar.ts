import type { Messages } from './en';

/** Machine-translated. */
export default {
  title: 'محوّل Markdown ⇄ HTML',
  short: 'حوّل Markdown إلى HTML نظيف مع معاينة مباشرة، أو HTML إلى Markdown من جديد',
  description: 'حوّل Markdown إلى HTML (مع جداول GitHub والشطب وقوائم المهام) وشاهد معاينة آمنة مباشرة، أو حوّل HTML من صفحة ويب أو بريد إلكتروني إلى Markdown مرتّب.',
  keywords: 'تحويل markdown إلى html تحويل html إلى markdown محول md إلى html معاينة github markdown جداول readme تحويل html إلى md markdown to html',
  underTheHood: 'تعرض مكتبة markdown-it (MIT) نص Markdown متّبعة CommonMark إضافة إلى جداول GitHub والشطب. يظهر HTML الموجود داخل Markdown كنص ما لم تسمح به، وتُحذف روابط \u2066javascript:\u2069. تعمل المعاينة في إطار معزول لا يستطيع تشغيل البرامج النصية ولا تحميل أي شيء من الإنترنت. يتحوّل HTML إلى Markdown بمكتبة turndown (MIT)، وتُزال البرامج النصية والأنماط.',
  input: 'Markdown أو HTML',
  placeholder: 'الصق Markdown أو HTML، أو أفلت ملف \u2066.md / .html\u2069…',
  direction: 'تحويل',
  auto: 'اكتشاف',
  toHtml: '\u2066Markdown → HTML\u2069',
  toMarkdown: '\u2066HTML → Markdown\u2069',
  linkify: 'تحويل عناوين الويب العادية إلى روابط',
  breaks: 'اعتبار كل فاصل سطر فاصلًا',
  html: 'السماح بـ HTML داخل Markdown',
  page: 'صفحة HTML كاملة (مع \u2066<head>\u2069)',
  bullet: 'رموز القائمة',
  empty: 'الصق Markdown أو HTML لتحويله.',
  madeHtml: '\u2066Markdown → HTML\u2069',
  madeMarkdown: '\u2066HTML → Markdown\u2069',
  tooSlow: 'استغرق هذا وقتًا طويلًا أو نفدت الذاكرة. جرّب مدخلًا أصغر.',
  preview: 'معاينة',
  previewNote: 'لا تُحمَّل الصور من الويب هنا؛ لا شيء يغادر جهازك.',
  untitled: 'مستند',
} as const satisfies Messages;
