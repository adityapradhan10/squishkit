import type { Messages } from './en';

/** Machine-translated. */
export default {
  title: 'مولّد UUID وULID',
  short: 'UUID v4 عشوائية وUUID v7 مرتبة زمنيًا وULID',
  description: 'أنشئ دفعة من معرّفات UUID العشوائية (v4) أو المرتبة زمنيًا (v7) أو ULID، ثم انسخها أو نزّلها.',
  keywords: 'uuid guid ulid معرف فريد عشوائي v4 v7 توليد',
  underTheHood:
    'تُبنى المعرّفات من مولّد الأرقام العشوائية التشفيري في متصفحك (crypto.getRandomValues). يتبع UUID v7 وULID معيار RFC 9562 ومواصفة ULID، ويبقيان مرتّبين حتى عند إنشاء عدة معرّفات في الملّي ثانية نفسها.',
  kind: 'النوع',
  uuid4: 'UUID v4 (عشوائي)',
  uuid7: 'UUID v7 (مرتّب زمنيًا)',
  uuid4Hint: '122 بتًا عشوائيًا. الخيار المعتاد حين لا يهم الترتيب.',
  uuid7Hint: 'يبدأ بالوقت الحالي، فتأتي المعرّفات الجديدة بعد القديمة. مناسب لمفاتيح قواعد البيانات.',
  ulidHint: '26 حرفًا، الوقت أولًا، بلا شرطات. يُرتّب حسب وقت الإنشاء.',
  upper: 'أحرف كبيرة',
  hyphens: 'تضمين الشرطات',
} as const satisfies Messages;
