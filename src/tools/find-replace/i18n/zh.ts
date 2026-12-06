import type { Messages } from './en';

/** Machine-translated. */
export default {
  title: '查找和替换',
  short: '用多条规则替换文本，支持普通文本和正则',
  description: '用一条或多条规则按顺序查找并替换文本。可匹配整词或大小写，也可使用带分组的正则表达式。',
  keywords: '查找替换 搜索替换 文本 正则 正则表达式 批量替换 多条规则',
  underTheHood: '规则在后台 worker 中按顺序执行，耗时过长的模式会在 3 秒后被停止，而不会卡住页面。正则表达式使用开启 Unicode 的 JavaScript 语法，^ 和 $ 匹配每一行。',
  input: '文本',
  placeholder: '粘贴文本，或拖入文本文件。',
  rules: '规则',
  find: '查找',
  findN: '规则 {n}',
  replace: '替换为',
  replaceHint: '用 $1 或 $<name> 引用分组，$& 表示整个匹配，\\n 表示换行。',
  matchCase: '区分大小写',
  wholeWord: '整词匹配',
  regex: '正则表达式',
  addRule: '添加规则',
  removeRule: '删除规则 {n}',
  count: '{count, plural, =0 {没有匹配} other {替换了 # 处}}',
  badPattern: '无效的模式：{message}',
  timeout: '这个模式运行超过 3 秒，已被停止。像 (a+)+ 这样嵌套重复的模式在某些文本上可能永远跑不完，请换一个更简单的。',
  empty: '结果显示在这里。',
} as const satisfies Messages;
