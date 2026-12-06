import type { Messages } from './en';

/** Machine-translated. */
export default {
  title: 'JSON से टाइप',
  short: 'JSON नमूने से TypeScript, Zod, Go, Rust या Python टाइप बनाएँ',
  description: 'JSON नमूना चिपकाएँ और मेल खाती टाइप परिभाषाएँ पाएँ: TypeScript इंटरफ़ेस, Zod स्कीमा, json टैग वाले Go स्ट्रक्ट, serde वाले Rust स्ट्रक्ट या Python TypedDict। सूची के कुछ आइटम में न मिलने वाले फ़ील्ड वैकल्पिक बनते हैं।',
  keywords: 'json से typescript json से ts इंटरफ़ेस json से zod json से go struct json से rust serde json से python typeddict json से टाइप बनाएँ json to typescript',
  underTheHood: 'हमारा अपना जनरेटर नमूने के हर मान को एक आकार में मिलाता है: सूची के कुछ आइटम में न मिलने वाला फ़ील्ड वैकल्पिक होता है, null उसे nullable बनाता है, 1 के साथ 1.5 होने पर दशमलव बनता है, और एक जैसे फ़ील्ड वाले ऑब्जेक्ट एक ही टाइप साझा करते हैं। अजीब कुंजियाँ भी चलती हैं: TypeScript में उद्धरण में, Go में json टैग, Rust में serde rename, Python में फ़ंक्शनल TypedDict रूप। टेस्ट TypeScript को कंपाइल करते हैं, Zod स्कीमा को नमूने पर चलाते हैं और Python चलाते हैं; Go और Rust आउटपुट केवल टेक्स्ट के रूप में जाँचा जाता है।',
  input: 'JSON',
  placeholder: 'JSON नमूना चिपकाएँ, या .json फ़ाइल छोड़ें…',
  language: 'भाषा',
  rootName: 'मूल टाइप का नाम',
  rootHint: 'नेस्टेड टाइप का नाम उनकी कुंजी से रखा जाता है।',
  empty: 'टाइप बनाने के लिए JSON नमूना चिपकाएँ।',
  badJson: 'यह मान्य JSON नहीं है',
  made: '{count, plural, =0 {किसी ऑब्जेक्ट टाइप की ज़रूरत नहीं} one {# टाइप} other {# टाइप}}',
  listHint: 'सबसे ऊपर का स्तर एक सूची है, इसलिए मूल टाइप एक आइटम बताता है और पूरी सूची के लिए …List टाइप जोड़ा गया है।',
  notes: {
    typescript: 'unknown का मतलब है कि नमूने में सीखने लायक कोई मान नहीं था (खाली सूची या केवल null)।',
    zod: 'zod चाहिए (npm install zod)। Zod 3 और 4 दोनों के साथ चलता है।',
    go: 'वैकल्पिक और nullable फ़ील्ड पॉइंटर हैं; मिली-जुली सूचियाँ any हैं। अपनी package पंक्ति जोड़ें।',
    rust: 'derive फ़ीचर के साथ serde चाहिए; मिले-जुले या अज्ञात मानों के लिए serde_json::Value उपयोग होता है।',
    python: 'Python 3.11 या नया (NotRequired और X | None)।',
  },
} as const satisfies Messages;
