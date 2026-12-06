import type { Messages } from './en';

/** Machine-translated. */
export default {
  title: 'الصور إلى PDF',
  short: 'حوّل الصور والمستندات الممسوحة ولقطات الشاشة إلى ملف PDF واحد، صورة في كل صفحة',
  description: 'ضع صور JPEG أو PNG أو WebP أو AVIF أو GIF أو BMP في ملف PDF واحد بالترتيب الذي تختاره. اختر A4 أو Letter أو حجم الصورة نفسها، والاتجاه والهوامش. تحتفظ الصور بجودتها الكاملة.',
  keywords: 'الصور إلى pdf تحويل jpg إلى pdf png إلى pdf صورة إلى pdf دمج الصور في pdf مسح ضوئي إلى pdf لقطة شاشة إلى pdf',
  underTheHood:
    'تنشئ pdf-lib (MIT) ملف PDF في عامل خلفي. تدخل ملفات JPEG كما هي بايتًا ببايت، فلا تفقد شيئًا من الجودة، وتُعدَّل صور الهاتف لتظهر مستقيمة وفق اتجاه EXIF. تُضمَّن PNG دون فقد. يفك متصفحك ترميز WebP وAVIF وGIF (الإطار الأول) وBMP، وتُحفظ بصيغة PNG إن كانت فيها شفافية، وإلا بصيغة JPEG بجودة 92. تبقى البيانات الوصفية داخل ملفات JPEG فيها.',
  add: 'أضف صورًا',
  drop: 'أفلت الصور هنا',
  run: 'أنشئ PDF',
  orderHint: 'صورة واحدة في كل صفحة، من الأعلى إلى الأسفل. استخدم الأسهم لتغيير الترتيب.',
  pageSize: 'حجم الصفحة',
  sizes: { a4: 'A4', letter: 'Letter الأمريكي', image: 'بحجم الصورة', legal: 'Legal الأمريكي', a5: 'A5', a3: 'A3' },
  orientation: 'الاتجاه',
  orientations: { auto: 'حسب كل صورة', portrait: 'طولي', landscape: 'عرضي' },
  margin: 'الهامش',
  margins: { none: 'بلا', small: 'صغير (6 مم)', large: 'كبير (13 مم)' },
  imageSizeHint: 'كل صفحة بحجم الصورة بدقة 96 بكسل لكل بوصة.',
  errors: {
    decode: 'تعذّرت قراءة الصورة {n}. ربما تكون تالفة؛ أزلها وحاول مجددًا.',
    tooLarge: 'الصورة {n} كبيرة جدًا لمعالجتها في المتصفح (أكثر من 100 ميغابكسل).',
  },
} as const satisfies Messages;
