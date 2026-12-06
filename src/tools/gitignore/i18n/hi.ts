import type { Messages } from './en';

/** Machine-translated. */
export default {
  title: '.gitignore जनरेटर',
  short: 'अपनी भाषाओं, फ़्रेमवर्क, एडिटर और OS के लिए GitHub के आधिकारिक टेम्पलेट से .gitignore बनाएँ',
  description: 'आप जो भाषाएँ, फ़्रेमवर्क, एडिटर और ऑपरेटिंग सिस्टम इस्तेमाल करते हैं उन्हें चुनें और एक संयुक्त .gitignore पाएँ, जो GitHub के आधिकारिक टेम्पलेट संग्रह से बना है। दोहराए गए पैटर्न हटा दिए जाते हैं, और आप अंत में अपने नियम जोड़ सकते हैं।',
  keywords: 'gitignore जनरेटर gitignore फ़ाइल बनाएँ gitignore टेम्पलेट node python java unity visual studio code macos ds_store git ignore ऑनलाइन',
  underTheHood: 'टेम्पलेट GitHub के github/gitignore संग्रह (CC0, सार्वजनिक डोमेन) की एक प्रति हैं, जो इस पेज के साथ ही आती है, इसलिए इस्तेमाल के दौरान कुछ भी डाउनलोड नहीं होता। सटीक संस्करण परिणाम के नीचे दिखाया गया है। हर टेम्पलेट अपनी टिप्पणियाँ ### नाम ### शीर्षक के नीचे रखता है। दोहराव हटाने पर, जो पैटर्न पहले आ चुका है उसे छोड़ दिया जाता है, जब तक दोनों प्रतियों के बीच कोई ! नियम न हो, क्योंकि तब क्रम मायने रखता है और दोनों रखी जाती हैं।',
  popular: 'लोकप्रिय',
  search: 'टेम्पलेट खोजें',
  searchPlaceholder: 'Node, Python, Unity, vscode…',
  count: '{count, plural, =0 {कोई टेम्पलेट मेल नहीं खाता} one {# टेम्पलेट} other {# टेम्पलेट}}',
  templates: 'टेम्पलेट',
  language: 'भाषा या फ़्रेमवर्क',
  global: 'एडिटर, OS या टूल',
  noMatch: 'कुछ नहीं मिला। छोटा नाम या “js” या “csharp” जैसी भाषा आज़माएँ।',
  selected: '{count, plural, one {# चुना गया} other {# चुने गए}}',
  remove: '{name} हटाएँ',
  custom: 'आपके अपने नियम',
  customHint: 'टेम्पलेट के बाद, अंत में जोड़े जाते हैं। हर पंक्ति में एक पैटर्न।',
  dedupe: 'दोहराए गए पैटर्न हटाएँ',
  empty: 'कम से कम एक टेम्पलेट चुनें या अपने नियम जोड़ें।',
  made: '{count, plural, =0 {केवल आपके नियम} one {# टेम्पलेट जोड़ा गया} other {# टेम्पलेट जोड़े गए}}',
  removed: '{count, plural, one {# दोहराव हटाया गया} other {# दोहराव हटाए गए}}',
  rename: 'कुछ ब्राउज़र डाउनलोड को शुरुआती बिंदु के बिना सहेजते हैं। अगर आपका भी ऐसा करता है, तो उसका नाम बदलकर .gitignore कर दें।',
  source: 'github/gitignore के टेम्पलेट, संस्करण {commit}, {date}',
  loadFailed: 'टेम्पलेट लोड नहीं हो सके। पेज फिर से लोड करें और दोबारा कोशिश करें।',
} as const satisfies Messages;
