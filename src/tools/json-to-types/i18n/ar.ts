import type { Messages } from './en';

/** Machine-translated. */
export default {
  title: 'من JSON إلى أنواع',
  short: 'أنشئ أنواع TypeScript أو Zod أو Go أو Rust أو Python من عيّنة JSON',
  description: 'الصق عيّنة JSON واحصل على تعريفات الأنواع المطابقة: واجهات TypeScript، أو مخطط Zod، أو بُنى Go بوسوم json، أو بُنى Rust مع serde، أو TypedDict في Python. تصبح الحقول الغائبة عن بعض عناصر القائمة اختيارية.',
  keywords: 'json إلى typescript json إلى واجهة ts json إلى zod json إلى go struct json إلى rust serde json إلى python typeddict إنشاء أنواع من json json to typescript',
  underTheHood: 'يدمج مولّدنا الخاص كل قيمة في العيّنة في شكل واحد: الحقل الغائب عن بعض عناصر القائمة يصبح اختياريًا، وnull يجعله قابلًا للإلغاء، و1 بجانب 1.5 يصبح عددًا عشريًا، والكائنات ذات الحقول نفسها تتشارك نوعًا واحدًا. وتبقى المفاتيح الغريبة صالحة: بين علامتي اقتباس في TypeScript، ووسوم json في Go، وإعادة تسمية serde في Rust، والصيغة الوظيفية لـ TypedDict في Python. تُصرّف الاختبارات ناتج TypeScript، وتشغّل مخطط Zod على العيّنة، وتشغّل ناتج Python؛ أما ناتج Go وRust فيُفحص كنص فقط.',
  input: 'JSON',
  placeholder: 'الصق عيّنة JSON، أو أفلت ملف \u2066.json\u2069…',
  language: 'اللغة',
  rootName: 'اسم النوع الجذر',
  rootHint: 'تُسمّى الأنواع المتداخلة بأسماء مفاتيحها.',
  empty: 'الصق عيّنة JSON لإنشاء الأنواع.',
  badJson: 'هذا ليس JSON صالحًا',
  made: '{count, plural, =0 {لا حاجة إلى أنواع كائنات} zero {# نوع} one {نوع واحد} two {نوعان} few {# أنواع} many {# نوعًا} other {# نوع}}',
  listHint: 'المستوى الأعلى قائمة، لذا يصف النوع الجذر عنصرًا واحدًا، وأُضيف نوع \u2066…List\u2069 للقائمة كاملة.',
  notes: {
    typescript: 'تعني \u2066unknown\u2069 أن العيّنة لم تحتوِ قيمة يُستدل منها (قائمة فارغة أو null فقط).',
    zod: 'يتطلب zod (\u2066npm install zod\u2069). يعمل مع Zod 3 و4.',
    go: 'الحقول الاختيارية والقابلة للإلغاء مؤشرات؛ والقوائم المختلطة من النوع \u2066any\u2069. أضف سطر \u2066package\u2069 الخاص بك.',
    rust: 'يتطلب serde مع ميزة \u2066derive\u2069؛ ويُستخدم \u2066serde_json::Value\u2069 للقيم المختلطة أو المجهولة.',
    python: 'Python 3.11 أو أحدث (\u2066NotRequired\u2069 و\u2066X | None\u2069).',
  },
} as const satisfies Messages;
