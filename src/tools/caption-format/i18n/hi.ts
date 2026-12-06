import type { Messages } from './en';

/** Machine-translated. */
export default {
  title: 'कैप्शन फ़ॉर्मैटर',
  short: 'हैशटैग और लाइन ब्रेक ठीक करें, और हर प्लेटफ़ॉर्म की लंबाई सीमा जाँचें',
  description: 'सोशल मीडिया कैप्शन फ़ॉर्मैट करें: दोहराए हैशटैग हटाएँ, उन्हें अंत में ले जाएँ, खाली लाइनें बनाए रखें, और देखें कि पोस्ट X, Bluesky, Threads, Mastodon, Instagram और LinkedIn पर कितनी लंबी है।',
  keywords: 'कैप्शन फ़ॉर्मैटर अक्षर गिनती सोशल मीडिया पोस्ट लंबाई हैशटैग लाइन ब्रेक instagram x twitter bluesky threads linkedin',
  underTheHood:
    'हर प्लेटफ़ॉर्म अपने ढंग से गिनता है: X चीनी, जापानी, कोरियाई और इमोजी को 2 और हर लिंक को 23 गिनता है, Mastodon लिंक को 23 गिनता है, और बाकी अक्षरों को वैसे गिनते हैं जैसे वे दिखते हैं। सीमाएँ सामान्य खातों की हैं, दिसंबर 2026 में जाँची गईं।',
  input: 'कैप्शन',
  placeholder: 'अपनी पोस्ट पेस्ट करें या लिखें।',
  format: 'फ़ॉर्मैट',
  dedupeTags: 'दोहराए हैशटैग हटाएँ',
  tagsToEnd: 'हैशटैग अंत में ले जाएँ',
  keepBlankLines: 'खाली लाइनें हटाने वाले ऐप में भी उन्हें बनाए रखें (एक अदृश्य अक्षर जोड़ता है)',
  limits: 'हर प्लेटफ़ॉर्म पर लंबाई',
  platform: 'प्लेटफ़ॉर्म',
  length: 'लंबाई',
  platforms: {
    x: 'X (मुफ़्त खाता)',
    bluesky: 'Bluesky',
    threads: 'Threads',
    mastodon: 'Mastodon (डिफ़ॉल्ट सर्वर सीमा)',
    instagram: 'Instagram कैप्शन',
    linkedin: 'LinkedIn पोस्ट',
  },
  fits: 'सीमा में है',
  over: '{count} ज़्यादा',
  tagsOver: '{max} से ज़्यादा हैशटैग',
  fold: '“more” से पहले दिखने वाले पहले {count} अक्षर:',
  limitsNote: 'सीमाएँ बदलती रहती हैं। पेड X खाते और कुछ Mastodon सर्वर लंबी पोस्ट की अनुमति देते हैं।',
  empty: 'आपका फ़ॉर्मैट किया कैप्शन और हर प्लेटफ़ॉर्म पर उसकी लंबाई यहाँ दिखेगी।',
} as const satisfies Messages;
