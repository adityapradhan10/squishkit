import type { Messages } from './en';

/** Machine-translated. */
export default {
  title: 'ترميز Base64 وفك ترميزه',
  short: 'نص أو ملفات إلى Base64 والعكس، قياسي أو آمن للروابط',
  description: 'رمّز نصًا أو أي ملف إلى Base64 (أو رابط data:)، أو فك ترميز Base64 إلى نص أو ملف قابل للتنزيل. يدعم Base64 الآمن للروابط والحشو الناقص.',
  keywords: 'base64 ترميز فك الترميز base64url رابط data تحويل ملف إلى base64 صورة إلى base64',
  underTheHood:
    'يُرمَّز النص بصيغة UTF-8، لذا تعمل كل اللغات. تُقرأ الملفات كبايتات خام. يقبل فك الترميز كلتا الأبجديتين وفواصل الأسطر وغياب حشو «=»، ويتعرّف على أنواع الملفات الشائعة من بايتاتها الأولى.',
  mode: 'الوضع',
  encode: 'ترميز',
  decode: 'فك الترميز',
  options: 'الخيارات',
  inputEncode: 'النص المراد ترميزه',
  inputDecode: 'Base64 المراد فك ترميزه',
  placeholderEncode: 'اكتب نصًا أو الصقه، أو أفلت أي ملف.',
  placeholderDecode: 'الصق Base64 أو رابط data:.',
  urlSafe: 'آمن للروابط (- و_ بدل + و/، دون حشو)',
  wrap: 'سطر جديد كل 76 حرفًا',
  dataUrl: 'كرابط data:',
  fileHint: 'لترميز ملف، أفلته في أي مكان من الصفحة أو اختره من الأعلى.',
  removeFile: 'إزالة الملف',
  invalid: 'هذا ليس Base64 صالحًا (مشكلة عند الحرف {position}).',
  binary: 'بيانات ثنائية: {type}، {size}',
  unknownType: 'نوع غير معروف',
  previewAlt: 'الصورة بعد فك الترميز',
  empty: 'تظهر النتيجة هنا.',
} as const satisfies Messages;
