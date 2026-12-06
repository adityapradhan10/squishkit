import type { Messages } from './en';

/** Machine-translated. */
export default {
  title: '.gitignore 生成器',
  short: '用 GitHub 官方模板为你的语言、框架、编辑器和操作系统生成 .gitignore',
  description: '选择你使用的语言、框架、编辑器和操作系统，即可得到一个合并后的 .gitignore，内容来自 GitHub 官方模板集合。重复的规则会被删除，你还可以在末尾加上自己的规则。',
  keywords: 'gitignore 生成器 创建 gitignore 文件 gitignore 模板 node python java unity visual studio code macos ds_store git 忽略 在线',
  underTheHood: '模板是 GitHub 的 github/gitignore 集合（CC0，公共领域）的副本，随本页面一起提供，因此使用时不会下载任何内容。具体版本显示在结果下方。每个模板的注释都保留在 ### 名称 ### 标题下。去重时，已经出现过的规则会被跳过；但如果两份之间有 ! 规则，顺序就有影响，两份都会保留。',
  popular: '常用',
  search: '搜索模板',
  searchPlaceholder: 'Node、Python、Unity、vscode…',
  count: '{count, plural, =0 {没有匹配的模板} other {# 个模板}}',
  templates: '模板',
  language: '语言或框架',
  global: '编辑器、系统或工具',
  noMatch: '没有匹配项。试试更短的名称，或“js”“csharp”这样的语言名。',
  selected: '{count, plural, other {已选 # 个}}',
  remove: '移除 {name}',
  custom: '自定义规则',
  customHint: '添加在末尾，位于模板之后。每行一条规则。',
  dedupe: '删除重复的规则',
  empty: '请至少选择一个模板，或添加自己的规则。',
  made: '{count, plural, =0 {仅自定义规则} other {已合并 # 个模板}}',
  removed: '{count, plural, other {已删除 # 条重复}}',
  rename: '有些浏览器保存下载文件时会去掉开头的点。如果是这样，请把它重命名为 .gitignore。',
  source: '模板来自 github/gitignore，版本 {commit}（{date}）',
  loadFailed: '无法加载模板。请刷新页面后重试。',
} as const satisfies Messages;
