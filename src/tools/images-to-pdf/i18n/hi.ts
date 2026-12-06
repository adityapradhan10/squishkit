import type { Messages } from './en';

/** Machine-translated. */
export default {
  title: 'इमेज से PDF',
  short: 'फ़ोटो, स्कैन और स्क्रीनशॉट को एक PDF में बदलें, हर पेज पर एक इमेज',
  description: 'JPEG, PNG, WebP, AVIF, GIF या BMP इमेज को अपने चुने क्रम में एक PDF में रखें। A4, Letter या इमेज का अपना आकार, ओरिएंटेशन और मार्जिन चुनें। फ़ोटो की पूरी गुणवत्ता बनी रहती है।',
  keywords: 'इमेज से pdf jpg से pdf png से pdf फ़ोटो से pdf तस्वीरें pdf में बदलें इमेज जोड़कर pdf स्कैन से pdf images to pdf',
  underTheHood:
    'pdf-lib (MIT) बैकग्राउंड वर्कर में PDF बनाता है। JPEG फ़ाइलें बाइट-दर-बाइट जाती हैं, इसलिए गुणवत्ता नहीं घटती, और फ़ोन की फ़ोटो EXIF ओरिएंटेशन से सीधी कर दी जाती हैं। PNG बिना नुकसान के जुड़ता है। WebP, AVIF, GIF (पहला फ़्रेम) और BMP आपका ब्राउज़र डिकोड करता है; पारदर्शिता हो तो PNG, नहीं तो क्वालिटी 92 वाले JPEG के रूप में रखे जाते हैं। JPEG फ़ाइलों के अंदर का मेटाडेटा उन्हीं में रहता है।',
  add: 'इमेज जोड़ें',
  drop: 'इमेज यहाँ छोड़ें',
  run: 'PDF बनाएँ',
  orderHint: 'हर पेज पर एक इमेज, ऊपर से नीचे। क्रम बदलने के लिए तीर उपयोग करें।',
  pageSize: 'पेज का आकार',
  sizes: { a4: 'A4', letter: 'US Letter', image: 'इमेज जितना', legal: 'US Legal', a5: 'A5', a3: 'A3' },
  orientation: 'ओरिएंटेशन',
  orientations: { auto: 'हर इमेज के अनुसार', portrait: 'पोर्ट्रेट', landscape: 'लैंडस्केप' },
  margin: 'मार्जिन',
  margins: { none: 'कोई नहीं', small: 'छोटा (6 mm)', large: 'बड़ा (13 mm)' },
  imageSizeHint: 'हर पेज 96 पिक्सेल प्रति इंच पर इमेज के आकार का होता है।',
  errors: {
    decode: 'इमेज {n} पढ़ी नहीं जा सकी। वह ख़राब हो सकती है; उसे हटाकर फिर कोशिश करें।',
    tooLarge: 'छवि {n} ब्राउज़र में प्रोसेस करने के लिए बहुत बड़ी है (100 मेगापिक्सल से ज़्यादा)।',
  },
} as const satisfies Messages;
