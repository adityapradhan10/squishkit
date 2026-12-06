import type { Messages } from './en';

/** Machine-translated. */
export default {
  title: '大小写转换',
  short: '大写、小写、标题、句首大写、camelCase、snake_case 等',
  description: '把英文等文字转为全大写、全小写、标题式或句首大写，或把名称转成 camelCase、PascalCase、snake_case、kebab-case 等代码风格。',
  keywords: '大小写转换 大写 小写 首字母大写 标题 uppercase lowercase camelcase 驼峰 下划线 snake case kebab case',
  underTheHood: '字母按浏览器的 Unicode 大小写规则转换，带重音的字母也能正确处理（ß 变为 SS）。中文、印地文、阿拉伯文等没有大小写的文字保持不变。',
  input: '文本',
  placeholder: '输入或粘贴文本，或拖入 .txt 文件。',
  example: 'the quick brown fox jumps over the lazy dog. it was a PDF tool, after all!\nuserAccountId\nXMLHttpRequest',
  style: '样式',
  styles: {
    upper: 'UPPER CASE（全大写）',
    lower: 'lower case（全小写）',
    title: 'Title Case（每词首字母大写）',
    sentence: 'Sentence case（句首大写）',
    swap: 'sWAP cASE（大小写互换）',
  },
  proseHint: '保留换行、空格和标点。',
  codeHint: '每行变成一个名称，去掉空格和标点。',
  empty: '转换后的文本显示在这里。',
} as const satisfies Messages;
