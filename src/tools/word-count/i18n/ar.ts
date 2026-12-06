import type { Messages } from './en';

/** Machine-translated. */
export default {
  title: 'عدّاد الكلمات والأحرف',
  short: 'الكلمات والأحرف والجمل ووقت القراءة',
  description: 'عُدّ الكلمات والأحرف والجمل والفقرات والأسطر، وقدّر وقت القراءة. يعمل مع كل اللغات، حتى التي لا تستخدم المسافات.',
  keywords: 'عداد الكلمات عد الأحرف الحروف الجمل الفقرات وقت القراءة مقال',
  underTheHood:
    'يعتمد العدّ على Intl.Segmenter في المتصفح، الذي يتبع قواعد يونيكود للكلمات والأحرف والجمل في كل لغة. يفترض وقت القراءة 238 كلمة في الدقيقة، ووقت الكلام 150.',
  input: 'النص',
  placeholder: 'اكتب نصًا أو الصقه، أو أفلت ملف ‎.txt.',
  counts: 'الإحصاءات',
  words: 'الكلمات',
  characters: 'الأحرف',
  charactersNoSpaces: 'الأحرف دون المسافات',
  sentences: 'الجمل',
  paragraphs: 'الفقرات',
  lines: 'الأسطر',
  reading: 'وقت القراءة',
  speaking: 'وقت الكلام',
} as const satisfies Messages;
