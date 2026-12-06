import type { Messages } from './en';

/** Machine-translated. */
export default {
  title: 'Markdown ⇄ HTML कनवर्टर',
  short: 'Markdown को लाइव पूर्वावलोकन के साथ साफ़ HTML में बदलें, या HTML को वापस Markdown में',
  description: 'Markdown को HTML में बदलें (GitHub जैसी टेबल, स्ट्राइकथ्रू और टास्क सूची के साथ) और सुरक्षित लाइव पूर्वावलोकन देखें, या किसी वेब पेज या ईमेल के HTML को साफ़ Markdown में बदलें।',
  keywords: 'markdown से html html से markdown कनवर्टर md से html पूर्वावलोकन github markdown टेबल readme html को md में बदलें markdown to html',
  underTheHood: 'Markdown को markdown-it (MIT) रेंडर करता है, जो CommonMark और GitHub टेबल व स्ट्राइकथ्रू का पालन करता है। Markdown के अंदर का HTML टेक्स्ट के रूप में दिखता है जब तक आप अनुमति न दें, और javascript: लिंक हटा दिए जाते हैं। पूर्वावलोकन एक सैंडबॉक्स फ़्रेम में चलता है जो स्क्रिप्ट नहीं चला सकता और इंटरनेट से कुछ लोड नहीं कर सकता। HTML को turndown (MIT) Markdown में बदलता है; स्क्रिप्ट और स्टाइल हटा दिए जाते हैं।',
  input: 'Markdown या HTML',
  placeholder: 'Markdown या HTML चिपकाएँ, या .md / .html फ़ाइल छोड़ें…',
  direction: 'बदलें',
  auto: 'पहचानें',
  toHtml: 'Markdown → HTML',
  toMarkdown: 'HTML → Markdown',
  linkify: 'सादे वेब पते को लिंक बनाएँ',
  breaks: 'हर लाइन ब्रेक को ब्रेक मानें',
  html: 'Markdown के अंदर HTML की अनुमति दें',
  page: 'पूरा HTML पेज (<head> के साथ)',
  bullet: 'सूची बुलेट',
  empty: 'बदलने के लिए Markdown या HTML चिपकाएँ।',
  madeHtml: 'Markdown → HTML',
  madeMarkdown: 'HTML → Markdown',
  tooSlow: 'इसमें बहुत समय लगा या मेमोरी कम पड़ गई। छोटा इनपुट आज़माएँ।',
  preview: 'पूर्वावलोकन',
  previewNote: 'यहाँ वेब से छवियाँ लोड नहीं होतीं; कुछ भी आपके डिवाइस से बाहर नहीं जाता।',
  untitled: 'दस्तावेज़',
} as const satisfies Messages;
