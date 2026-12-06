import type { Messages } from './en';

/** Machine-translated. */
export default {
  title: 'JSON 对比',
  short: '按语义对比两个 JSON 文档：哪些被添加、删除或修改，并给出路径',
  description: '对比两个 JSON 文档，准确查看哪些值被添加、删除或修改，每项都带有路径。忽略键的顺序和格式，列表项可以按 id 匹配，结果可下载为 JSON Patch。',
  keywords: 'json 对比 json diff 比较两个 json 在线 json 比较 语义对比 api 响应对比 json patch rfc 6902 json 差异',
  underTheHood: '我们自己的结构化对比：键的顺序、空白和数字写法（1.0 = 1，1e2 = 100）不算作修改，长整数逐位比较。列表会先对齐，因此插入一项只算一处修改，被替换的项会与最相似的项配对。JSON Patch（RFC 6902）可把原文档变成修改后的文档；我们的测试在数百对随机文档上应用它来验证。',
  original: '原始 JSON',
  changed: '修改后的 JSON',
  placeholder: '粘贴 JSON，或拖入 .json 文件…',
  matchKey: '按字段匹配列表项',
  matchKeyHint: '适用于带 id 的对象列表（如 id 或 sku），这样移动过的项不会被算作修改。留空则按位置匹配。',
  empty: '粘贴两个 JSON 文档即可对比。',
  badJson: '这不是有效的 JSON',
  identical: '没有差异：两个文档含义相同。',
  added: '{count, plural, other {# 处添加}}',
  removed: '{count, plural, other {# 处删除}}',
  changedCount: '{count, plural, other {# 处修改}}',
  kinds: { added: '添加：', removed: '删除：', changed: '修改：' },
  to: '改为',
  copyReport: '复制报告',
  downloadPatch: 'JSON Patch',
  more: '还有 {count, plural, other {# 处修改}}未显示；复制的报告包含全部内容。',
  noPatch: '按字段匹配的列表项无法写成 JSON Patch。清空该字段即可下载。',
} as const satisfies Messages;
