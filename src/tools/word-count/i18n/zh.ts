import type { Messages } from './en';

/** Machine-translated. */
export default {
  title: '字数统计',
  short: '统计词数、字符数、句子数和阅读时间',
  description: '统计词数、字符数、句子、段落和行数，并估算阅读时间。适用于所有语言，包括不用空格分词的语言。',
  keywords: '字数统计 字数 词数 字符数 句子 段落 阅读时间 作文',
  underTheHood: '统计使用浏览器的 Intl.Segmenter，它按各语言的 Unicode 规则划分词、字符和句子。阅读时间按每分钟 238 词计算，朗读按每分钟 150 词计算。',
  input: '文本',
  placeholder: '输入或粘贴文本，或拖入 .txt 文件。',
  counts: '统计结果',
  words: '词数',
  characters: '字符数',
  charactersNoSpaces: '不含空格的字符数',
  sentences: '句子',
  paragraphs: '段落',
  lines: '行数',
  reading: '阅读时间',
  speaking: '朗读时间',
} as const satisfies Messages;
