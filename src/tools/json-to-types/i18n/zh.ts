import type { Messages } from './en';

/** Machine-translated. */
export default {
  title: 'JSON 转类型',
  short: '根据 JSON 示例生成 TypeScript、Zod、Go、Rust 或 Python 类型',
  description: '粘贴一段 JSON 示例，即可得到对应的类型定义：TypeScript 接口、Zod 模式、带 json 标签的 Go 结构体、使用 serde 的 Rust 结构体或 Python TypedDict。在列表部分条目中缺失的字段会成为可选字段。',
  keywords: 'json 转 typescript json 转 ts 接口 json 转 zod json 转 go 结构体 json 转 rust serde json 转 python typeddict 根据 json 生成类型 json to typescript',
  underTheHood: '我们自己的生成器会把示例中的每个值合并成一个结构：在列表部分条目中缺失的字段变为可选，null 使其可为空，1 与 1.5 同时出现则为小数，字段相同的对象共用一个类型。特殊的键名同样可用：TypeScript 中加引号，Go 中用 json 标签，Rust 中用 serde 重命名，Python 中用 TypedDict 函数式写法。测试会编译 TypeScript、用示例运行 Zod 模式并执行 Python；Go 和 Rust 的输出只做文本检查。',
  input: 'JSON',
  placeholder: '粘贴 JSON 示例，或拖入 .json 文件…',
  language: '语言',
  rootName: '根类型名称',
  rootHint: '嵌套类型以其键名命名。',
  empty: '粘贴 JSON 示例即可生成类型。',
  badJson: '这不是有效的 JSON',
  made: '{count, plural, =0 {无需对象类型} other {# 个类型}}',
  listHint: '顶层是一个列表，因此根类型描述其中一项，并为整个列表添加了 …List 类型。',
  notes: {
    typescript: 'unknown 表示示例中没有可推断的值（空列表或只有 null）。',
    zod: '需要 zod（npm install zod）。适用于 Zod 3 和 4。',
    go: '可选和可为空的字段使用指针；混合列表为 any。请自行添加 package 行。',
    rust: '需要启用 derive 特性的 serde；混合或未知的值使用 serde_json::Value。',
    python: '需要 Python 3.11 或更高版本（NotRequired 和 X | None）。',
  },
} as const satisfies Messages;
