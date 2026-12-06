import type { Messages } from './en';

/** Machine-translated. */
export default {
  title: 'SQL फ़ॉर्मेटर',
  short: 'PostgreSQL, MySQL, SQL Server, SQLite, BigQuery और अन्य के लिए SQL को सुंदर बनाएँ',
  description: 'बिखरी SQL को पढ़ने लायक, एक-सी इंडेंट वाली क्वेरी में बदलें, अपनी बोली में: PostgreSQL, MySQL, SQL Server, Oracle, SQLite, BigQuery, Snowflake और अन्य।',
  keywords: 'sql फ़ॉर्मेटर sql ब्यूटीफ़ायर sql फ़ॉर्मेट क्वेरी postgresql mysql sql server t-sql oracle sqlite bigquery snowflake इंडेंट',
  underTheHood: 'sql-formatter (MIT) को बैकग्राउंड थ्रेड में इस्तेमाल करता है। यह सिर्फ़ खाली जगह बदलता है और, आप चाहें तो, कीवर्ड, टाइप और फ़ंक्शन के अक्षरों का केस; नाम, स्ट्रिंग और टिप्पणियाँ जैसी लिखी हैं वैसी ही रहती हैं। यह फ़ॉर्मेट करता है; क्वेरी सही है या नहीं, यह नहीं जाँचता और उसे चलाता भी नहीं।',
  input: 'SQL',
  placeholder: 'SQL चिपकाएँ, या .sql फ़ाइल छोड़ें…',
  dialect: 'बोली (डायलेक्ट)',
  keywordCase: 'कीवर्ड',
  upper: 'बड़े अक्षर',
  lower: 'छोटे अक्षर',
  preserve: 'जैसा लिखा है',
  indent: 'इंडेंट',
  spaces2: '2 स्पेस',
  spaces4: '4 स्पेस',
  tabs: 'टैब',
  empty: 'फ़ॉर्मेट करने के लिए SQL चिपकाएँ।',
  cantRead: 'इसे {dialect} के रूप में नहीं पढ़ा जा सका। उद्धरण चिह्न और ब्रैकेट जाँचें, या दूसरी बोली चुनें',
  near: 'यहाँ के पास:',
  tooSlow: 'फ़ॉर्मेट होने में बहुत समय लगा। SQL का छोटा हिस्सा आज़माएँ।',
} as const satisfies Messages;
