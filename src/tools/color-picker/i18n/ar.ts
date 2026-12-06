import type { Messages } from './en';

/** Machine-translated. */
export default {
  title: 'منتقي الألوان ومحوّلها',
  short: 'حوّل اللون بين HEX وRGB وHSL وHWB وOKLCH وLAB وغيرها؛ والتقطه من الشاشة',
  description: 'اكتب لونًا أو اختره لتحصل عليه بصيغ \u2066HEX\u2069 و\u2066RGB\u2069 و\u2066HSL\u2069 و\u2066HWB\u2069 و\u2066OKLCH\u2069 و\u2066OKLab\u2069 و\u2066LAB\u2069 و\u2066LCH\u2069 و\u2066Display P3\u2069، مع أقرب اسم CSS له وتباينه على الأبيض والأسود.',
  keywords: 'منتقي الألوان محول الألوان hex إلى rgb rgb إلى hex hsl oklch lab lch display p3 ألوان css قطارة رمز اللون',
  underTheHood: 'تتم التحويلات بمكتبة \u2066culori\u2069 (MIT). تُعاد الألوان الواقعة خارج نطاق sRGB (من OKLCH أو Display P3) إلى النطاق في HEX وRGB وHSL وHWB بخفض التشبّع، مع الحفاظ على درجة اللون والإضاءة. تستخدم القطّارة ميزة EyeDropper في متصفحك (Chrome وEdge على الحاسوب)؛ ولا يُلتقط أو يُرسل أي شيء من الشاشة.',
  color: 'اللون',
  colorHint: 'أي لون CSS: \u2066#1e90ff\u2069 أو \u2066rgb(30 144 255)\u2069 أو \u2066hsl(…)\u2069 أو \u2066oklch(…)\u2069 أو اسم مثل \u2066tomato\u2069.',
  pick: 'التقط لونًا من الشاشة',
  invalid: 'هذا ليس لونًا يفهمه CSS.',
  values: 'القيم',
  swatch: 'عيّنة اللون {color}',
  nameExact: 'اسم CSS: {name}',
  nameClose: 'أقرب اسم CSS: {name}',
  contrast: 'التباين {white} على الأبيض، و{black} على الأسود',
  outOfGamut: 'هذا اللون خارج sRGB، لذا تعرض HEX وRGB وHSL وHWB أقرب لون تستطيع إظهاره الشاشات التي لا تدعم النطاق الواسع.',
  rows: { hex: 'HEX', rgb: 'RGB', hsl: 'HSL', hwb: 'HWB', oklch: 'OKLCH', oklab: 'OKLab', lab: 'LAB', lch: 'LCH', p3: 'Display P3' },
  empty: 'اكتب لونًا لتحويله.',
} as const satisfies Messages;
