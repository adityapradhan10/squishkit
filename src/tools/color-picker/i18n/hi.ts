import type { Messages } from './en';

/** Machine-translated. */
export default {
  title: 'कलर पिकर और कन्वर्टर',
  short: 'रंग को HEX, RGB, HSL, HWB, OKLCH, LAB आदि में बदलें; स्क्रीन से रंग चुनें',
  description: 'कोई रंग लिखें या चुनें और उसे HEX, RGB, HSL, HWB, OKLCH, OKLab, LAB, LCH और Display P3 में पाएँ, साथ में सबसे नज़दीकी CSS नाम और सफ़ेद व काले पर कंट्रास्ट।',
  keywords: 'कलर पिकर रंग कन्वर्टर hex से rgb rgb से hex hsl oklch lab lch display p3 css रंग आईड्रॉपर रंग कोड',
  underTheHood: 'रूपांतरण culori (MIT) से होते हैं। sRGB सीमा से बाहर के रंग (OKLCH या Display P3 से) HEX, RGB, HSL और HWB के लिए क्रोमा घटाकर सीमा में लाए जाते हैं, जिससे ह्यू और चमक बनी रहती है। आईड्रॉपर आपके ब्राउज़र की EyeDropper सुविधा इस्तेमाल करता है (डेस्कटॉप पर Chrome और Edge); स्क्रीन का कुछ भी कैप्चर या भेजा नहीं जाता।',
  color: 'रंग',
  colorHint: 'कोई भी CSS रंग: #1e90ff, rgb(30 144 255), hsl(…), oklch(…), या tomato जैसा नाम।',
  pick: 'स्क्रीन से रंग चुनें',
  invalid: 'यह ऐसा रंग नहीं है जिसे CSS समझता हो।',
  values: 'मान',
  swatch: '{color} का नमूना',
  nameExact: 'CSS नाम: {name}',
  nameClose: 'सबसे नज़दीकी CSS नाम: {name}',
  contrast: 'कंट्रास्ट: सफ़ेद पर {white}, काले पर {black}',
  outOfGamut: 'यह रंग sRGB से बाहर है, इसलिए HEX, RGB, HSL और HWB वह सबसे नज़दीकी रंग दिखाते हैं जो बिना वाइड गैमट वाली स्क्रीन दिखा सकती है।',
  rows: { hex: 'HEX', rgb: 'RGB', hsl: 'HSL', hwb: 'HWB', oklch: 'OKLCH', oklab: 'OKLab', lab: 'LAB', lch: 'LCH', p3: 'Display P3' },
  empty: 'बदलने के लिए कोई रंग लिखें।',
} as const satisfies Messages;
