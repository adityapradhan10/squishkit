import type { Messages } from './en';

/** Machine-translated. */
export default {
  title: 'टेक्स्ट क्लीनर',
  short: 'स्पेस, लाइन ब्रेक, स्मार्ट कोट और छिपे अक्षर ठीक करें',
  description: 'कॉपी किया गया टेक्स्ट साफ़ करें: छिपे अक्षर और फ़ालतू स्पेस हटाएँ, लाइन ब्रेक और खाली लाइनें ठीक करें, स्मार्ट कोट सीधे करें और ऐक्सेंट हटाएँ।',
  keywords: 'टेक्स्ट साफ़ करें फ़ालतू स्पेस हटाएँ लाइन ब्रेक खाली लाइन छिपे अक्षर zero width smart quotes whitespace',
  underTheHood:
    'हर नियम एक छोटा, स्पष्ट बदलाव है जो लिखते-लिखते चलता है। ज़ीरो-विड्थ जॉइनर कभी नहीं हटाए जाते, क्योंकि हिंदी, अरबी और इमोजी को उनकी ज़रूरत होती है, और केवल लैटिन, ग्रीक और सिरिलिक ऐक्सेंट हटाए जाते हैं।',
  input: 'टेक्स्ट',
  placeholder: 'साफ़ करने के लिए टेक्स्ट पेस्ट करें, या .txt फ़ाइल छोड़ें।',
  fix: 'ठीक करें',
  rules: {
    lineEndings: 'Windows और पुराने Mac वाले लाइन-अंत',
    invisible: 'छिपे अक्षर (ज़ीरो-विड्थ स्पेस, BOM, सॉफ़्ट हाइफ़न, दिशा चिह्न)',
    spaces: 'नो-ब्रेक और दूसरे अजीब स्पेस',
    trimLines: 'लाइनों के शुरू और अंत के स्पेस',
    collapseSpaces: 'शब्दों के बीच दोहराए गए स्पेस',
    quotes: 'स्मार्ट कोट, डैश और … को सादे ASCII में',
    accents: 'ऐक्सेंट हटाएँ (é → e)',
    joinLines: 'टूटी लाइनों को पैराग्राफ़ में जोड़ें',
  },
  blankLines: 'खाली लाइनें',
  blankKeep: 'रहने दें',
  blankCollapse: 'लगातार अधिकतम एक',
  blankRemove: 'सब हटाएँ',
  changes: 'बदलाव',
  changed: {
    lineEndings: '{count, plural, one {# लाइन-अंत बदला} other {# लाइन-अंत बदले}}',
    invisible: '{count, plural, one {# छिपा अक्षर हटाया} other {# छिपे अक्षर हटाए}}',
    spaces: '{count, plural, one {# अजीब स्पेस बदला} other {# अजीब स्पेस बदले}}',
    trimLines: '{count, plural, one {# लाइन-किनारे से स्पेस हटाए} other {# लाइन-किनारों से स्पेस हटाए}}',
    collapseSpaces: '{count, plural, one {दोहराए स्पेस की # जगह ठीक की} other {दोहराए स्पेस की # जगहें ठीक कीं}}',
    quotes: '{count, plural, one {# कोट या डैश सीधा किया} other {# कोट और डैश सीधे किए}}',
    accents: '{count, plural, one {# ऐक्सेंट हटाया} other {# ऐक्सेंट हटाए}}',
    joinLines: '{count, plural, one {# लाइन ब्रेक जोड़ा} other {# लाइन ब्रेक जोड़े}}',
    blankLines: '{count, plural, one {खाली लाइनों का # समूह हटाया} other {खाली लाइनों के # समूह हटाए}}',
  },
  nothing: 'इन सेटिंग्स से ठीक करने को कुछ नहीं है।',
  empty: 'साफ़ किया गया टेक्स्ट यहाँ दिखेगा।',
} as const satisfies Messages;
