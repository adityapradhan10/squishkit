import type { Messages } from './en';

/** Machine-translated. */
export default {
  title: 'فك ترميز JWT',
  short: 'اقرأ ترويسة رمز JWT ومطالباته وتاريخ انتهائه',
  description: 'الصق رمز JSON Web Token لترى ترويسته وحمولته، ومتى صدر ومتى ينتهي. لا يغادر الرمز هذا التبويب أبدًا.',
  keywords: 'jwt json web token فك ترميز bearer مطالبات exp انتهاء jws oauth',
  underTheHood:
    'يُقسَّم الرمز إلى أجزائه الثلاثة، ويُفك ترميز كل جزء بصيغة base64url باستخدام واجهات المتصفح نفسه. هذا يقرأ الرمز فقط ولا يتحقق من التوقيع، لأن ذلك يتطلب المفتاح السري أو العام.',
  input: 'الرمز',
  placeholder: 'eyJhbGciOi…',
  decoded: 'بعد فك الترميز',
  empty: 'الصق رمزًا لفك ترميزه.',
  notVerified: 'لا يُتحقق من التوقيع. يمكن لأي شخص إنشاء رمز بأي مطالبات، فلا تثق بهذه القيم ما لم يتحقق منها خادمك.',
  statusLabel: 'الحالة',
  algorithm: 'الخوارزمية',
  header: 'الترويسة',
  payload: 'الحمولة',
  status: {
    valid: 'لم تنتهِ صلاحيته',
    expired: 'انتهت صلاحيته',
    notYet: 'غير صالح بعد',
    noExpiry: 'بلا تاريخ انتهاء',
  },
  claims: {
    iat: 'تاريخ الإصدار',
    nbf: 'صالح ابتداءً من',
    exp: 'ينتهي في',
    iss: 'المُصدِر',
    sub: 'الموضوع',
    aud: 'الجمهور',
  },
  errors: {
    parts: 'هذا ليس رمز JWT. يتكون الرمز من ثلاثة أجزاء تفصل بينها نقاط.',
    encrypted: 'هذا رمز مشفّر (JWE). لا يمكن قراءته دون مفتاح فك التشفير.',
    base64: 'أحد أجزاء الرمز ليس بصيغة base64url صالحة.',
    headerJson: 'ترويسة الرمز ليست JSON صالحًا.',
  },
} as const satisfies Messages;
