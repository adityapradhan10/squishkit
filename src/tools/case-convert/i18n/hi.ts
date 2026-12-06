import type { Messages } from './en';

/** Machine-translated. */
export default {
  title: 'केस कन्वर्टर',
  short: 'UPPER, lower, Title, Sentence, camelCase, snake_case और भी',
  description: 'टेक्स्ट को अपर केस, लोअर केस, टाइटल केस या सेंटेंस केस में बदलें, या नामों को camelCase, PascalCase, snake_case, kebab-case जैसी कोड शैलियों में बदलें।',
  keywords: 'केस कन्वर्टर बड़े अक्षर छोटे अक्षर टाइटल केस uppercase lowercase camelcase snake case kebab case',
  underTheHood:
    'अक्षर आपके ब्राउज़र के यूनिकोड केस नियमों से बदले जाते हैं, इसलिए ऐक्सेंट वाले अक्षर भी सही बदलते हैं (ß से SS)। जिन लिपियों में बड़े अक्षर नहीं होते, जैसे हिंदी, अरबी और चीनी, वे जैसी हैं वैसी रहती हैं।',
  input: 'टेक्स्ट',
  placeholder: 'टेक्स्ट लिखें या पेस्ट करें, या .txt फ़ाइल छोड़ें।',
  example: 'the quick brown fox jumps over the lazy dog. it was a PDF tool, after all!\nuserAccountId\nXMLHttpRequest',
  style: 'शैली',
  styles: {
    upper: 'UPPER CASE (बड़े अक्षर)',
    lower: 'lower case (छोटे अक्षर)',
    title: 'Title Case (हर शब्द बड़ा)',
    sentence: 'Sentence case (वाक्य की शुरुआत)',
    swap: 'sWAP cASE (उलटा)',
  },
  proseHint: 'लाइन ब्रेक, स्पेस और विराम चिह्न बने रहते हैं।',
  codeHint: 'हर लाइन एक नाम बन जाती है। स्पेस और विराम चिह्न हटा दिए जाते हैं।',
  empty: 'बदला हुआ टेक्स्ट यहाँ दिखेगा।',
} as const satisfies Messages;
