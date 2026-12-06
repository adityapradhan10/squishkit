import type { Messages } from './en';

/** Machine-translated. */
export default {
  title: 'URL एनकोड और डीकोड',
  short: 'URL के लिए टेक्स्ट को परसेंट-एनकोड करें, या %20 जैसा टेक्स्ट डीकोड करें',
  description: 'URL क्वेरी या पाथ, पूरे URL या फ़ॉर्म डेटा के लिए टेक्स्ट को परसेंट-एनकोड करें, या वापस डीकोड करें। हर भाषा और इमोजी के साथ काम करता है।',
  keywords: 'url एनकोड डीकोड percent encoding urlencode urldecode encodeURIComponent query string %20',
  underTheHood: 'टेक्स्ट UTF-8 बाइट्स बनता है, और URL के उस हिस्से में जो बाइट मान्य नहीं है वह %XX बन जाता है, RFC 3986 के अनुसार। डीकोड करते समय बताया जाता है कि टूटा % क्रम कहाँ से शुरू होता है।',
  mode: 'मोड',
  encode: 'एनकोड',
  decode: 'डीकोड',
  inputEncode: 'एनकोड करने के लिए टेक्स्ट',
  inputDecode: 'डीकोड करने के लिए टेक्स्ट',
  placeholder: 'टेक्स्ट लिखें या पेस्ट करें।',
  exampleEncode: 'name=Zoë & friends/100% sure?',
  exampleDecode: 'name%3DZo%C3%AB%20%26%20friends%2F100%25%20sure%3F',
  scope: 'किस रूप में एनकोड करें',
  component: 'URL का हिस्सा',
  url: 'पूरा URL',
  form: 'फ़ॉर्म डेटा',
  hints: {
    component: 'क्वेरी वैल्यू या पाथ के हिस्से के लिए: / ? & = # जैसे अक्षर भी एनकोड होते हैं।',
    url: 'URL की बनावट देने वाले अक्षर (: / ? & = #) वैसे ही रहते हैं।',
    form: 'URL के हिस्से जैसा, पर स्पेस + बन जाते हैं, जैसे HTML फ़ॉर्म भेजने पर।',
  },
  invalid: 'अक्षर {position} पर टूटा % क्रम।',
  empty: 'नतीजा यहाँ दिखेगा।',
} as const satisfies Messages;
