import type { Messages } from './en';

/** Machine-translated. */
export default {
  title: 'Base64 एनकोड और डीकोड',
  short: 'टेक्स्ट या फ़ाइल को Base64 में और वापस, सामान्य या URL-safe',
  description: 'टेक्स्ट या किसी भी फ़ाइल को Base64 (या data: URL) में एनकोड करें, या Base64 को वापस टेक्स्ट या डाउनलोड करने लायक फ़ाइल में डीकोड करें। URL-safe Base64 और छूटी पैडिंग भी संभाली जाती है।',
  keywords: 'base64 एनकोड डीकोड base64url data url फ़ाइल को base64 इमेज को base64 atob btoa',
  underTheHood:
    'टेक्स्ट UTF-8 में एनकोड होता है, इसलिए हर भाषा चलती है। फ़ाइलें कच्चे बाइट्स के रूप में पढ़ी जाती हैं। डीकोड करते समय दोनों वर्णमालाएँ, लाइन ब्रेक और छूटी “=” पैडिंग स्वीकार होती है, और आम फ़ाइल प्रकार उनके पहले बाइट्स से पहचाने जाते हैं।',
  mode: 'मोड',
  encode: 'एनकोड',
  decode: 'डीकोड',
  options: 'विकल्प',
  inputEncode: 'एनकोड करने के लिए टेक्स्ट',
  inputDecode: 'डीकोड करने के लिए Base64',
  placeholderEncode: 'टेक्स्ट लिखें या पेस्ट करें, या कोई भी फ़ाइल छोड़ें।',
  placeholderDecode: 'Base64 या data: URL पेस्ट करें।',
  urlSafe: 'URL-safe (+ और / की जगह - और _, बिना पैडिंग)',
  wrap: 'हर 76 अक्षरों पर नई लाइन',
  dataUrl: 'data: URL के रूप में',
  fileHint: 'फ़ाइल एनकोड करने के लिए उसे पेज पर कहीं भी छोड़ें या ऊपर से चुनें।',
  removeFile: 'फ़ाइल हटाएँ',
  invalid: 'यह मान्य Base64 नहीं है (अक्षर {position} पर समस्या)।',
  binary: 'बाइनरी डेटा: {type}, {size}',
  unknownType: 'अज्ञात प्रकार',
  previewAlt: 'डीकोड की गई इमेज',
  empty: 'नतीजा यहाँ दिखेगा।',
} as const satisfies Messages;
