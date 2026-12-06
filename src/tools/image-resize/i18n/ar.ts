import type { Messages } from './en';

/** Machine-translated. */
export default {
  title: 'تغيير حجم الصور وتحويلها',
  short: 'غيّر المقاس أو الصيغة: JPEG وPNG وWebP وAVIF',
  description: 'غيّر مقاس الصور بنسبة مئوية، أو لتناسب إطارًا، أو إلى مقاس محدد، وحوّل بين JPEG وPNG وWebP وAVIF. يمكن فتح GIF وBMP أيضًا.',
  keywords: 'تغيير حجم الصورة مقاس تصغير تكبير أبعاد بكسل تحويل jpg إلى png png إلى jpg webp avif gif bmp',
  underTheHood:
    'تُعاد العيّنات بمرشّح Lanczos3 في الضوء الخطي (كما في كثير من برامج تحرير الصور)، ثم يُعاد ترميز الصورة بـ MozJPEG أو libwebp أو libavif أو OxiPNG في عامل خلفي.',
  add: 'أضف صورًا',
  run: 'تغيير الحجم',
  drop: 'أفلت الصور هنا',
  size: 'المقاس',
  fit: 'ملاءمة داخل',
  percent: 'نسبة مئوية',
  exact: 'مقاس محدد',
  scale: 'النسبة (%)',
  maxWidth: 'أقصى عرض',
  maxHeight: 'أقصى ارتفاع',
  width: 'العرض',
  height: 'الارتفاع',
  px: 'بكسل',
  fitHint: 'تُحفظ النِّسب. تبقى الصور الأصغر بمقاسها.',
  keepRatio: 'حافظ على النِّسب (الارتفاع يتبع العرض)',
  format: 'الصيغة',
  same: 'مثل الأصل',
  quality: 'الجودة',
  errors: {
    decode: 'تعذّرت قراءة هذه الصورة. قد تكون تالفة أو بترميز غير مألوف.',
    tooLarge: 'الصورة أو المقاس المطلوب أكبر مما يمكن معالجته في المتصفح (أكثر من 100 ميغابكسل).',
    encode: 'تعذّرت الكتابة بهذه الصيغة. جرّب صيغة أخرى.',
  },
} as const satisfies Messages;
