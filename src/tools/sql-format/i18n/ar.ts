import type { Messages } from './en';

/** Machine-translated. */
export default {
  title: 'منسّق SQL',
  short: 'نسّق SQL لـ PostgreSQL وMySQL وSQL Server وSQLite وBigQuery وغيرها',
  description: 'حوّل SQL غير المرتب إلى استعلامات مقروءة بمسافات بادئة متسقة، باللهجة التي تستخدمها: \u2066PostgreSQL\u2069 و\u2066MySQL\u2069 و\u2066SQL Server\u2069 و\u2066Oracle\u2069 و\u2066SQLite\u2069 و\u2066BigQuery\u2069 و\u2066Snowflake\u2069 وغيرها.',
  keywords: 'منسق sql تجميل sql تنسيق استعلام postgresql mysql sql server t-sql oracle sqlite bigquery snowflake مسافة بادئة',
  underTheHood: 'يستخدم \u2066sql-formatter\u2069 (MIT) في خيط خلفي. يغيّر المسافات فقط، وإن شئت حالة أحرف الكلمات المفتاحية والأنواع والدوال؛ وتبقى الأسماء والنصوص والتعليقات كما كُتبت تمامًا. إنه ينسّق فقط؛ لا يتحقق من صحة الاستعلام ولا يشغّله.',
  input: 'SQL',
  placeholder: 'الصق SQL، أو أفلت ملف \u2066.sql\u2069…',
  dialect: 'اللهجة',
  keywordCase: 'الكلمات المفتاحية',
  upper: 'أحرف كبيرة',
  lower: 'أحرف صغيرة',
  preserve: 'كما كُتبت',
  indent: 'المسافة البادئة',
  spaces2: 'مسافتان',
  spaces4: '4 مسافات',
  tabs: 'علامات جدولة',
  empty: 'الصق SQL لتنسيقه.',
  cantRead: 'تعذّرت قراءته على أنه {dialect}. تحقق من علامات الاقتباس والأقواس، أو اختر لهجة أخرى',
  near: 'قرب:',
  tooSlow: 'استغرق التنسيق وقتًا طويلًا. جرّب جزءًا أصغر من SQL.',
} as const satisfies Messages;
