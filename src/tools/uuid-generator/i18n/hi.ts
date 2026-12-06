import type { Messages } from './en';

/** Machine-translated. */
export default {
  title: 'UUID और ULID जनरेटर',
  short: 'रैंडम UUID v4, समय-क्रम वाले UUID v7 और ULID',
  description: 'एक साथ कई रैंडम UUID (v4), समय-क्रम वाले UUID (v7) या ULID बनाएँ, फिर उन्हें कॉपी या डाउनलोड करें।',
  keywords: 'uuid guid ulid यूनिक आईडी पहचानकर्ता रैंडम v4 v7 बनाएँ',
  underTheHood:
    'आईडी आपके ब्राउज़र के क्रिप्टोग्राफ़िक रैंडम नंबर जनरेटर (crypto.getRandomValues) से बनती हैं। UUID v7 और ULID, RFC 9562 और ULID स्पेसिफ़िकेशन का पालन करते हैं, और एक ही मिलीसेकंड में कई बनने पर भी क्रम में रहते हैं।',
  kind: 'प्रकार',
  uuid4: 'UUID v4 (रैंडम)',
  uuid7: 'UUID v7 (समय-क्रम)',
  uuid4Hint: '122 रैंडम बिट। जब क्रम मायने न रखे तब आम विकल्प।',
  uuid7Hint: 'मौजूदा समय से शुरू होता है, इसलिए नई आईडी पुरानी के बाद आती हैं। डेटाबेस कुंजी के लिए अच्छा।',
  ulidHint: '26 अक्षर, पहले समय, कोई हाइफ़न नहीं। बनने के समय के क्रम में रहती है।',
  upper: 'बड़े अक्षर',
  hyphens: 'हाइफ़न शामिल करें',
} as const satisfies Messages;
