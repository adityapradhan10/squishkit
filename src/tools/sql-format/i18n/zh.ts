import type { Messages } from './en';

/** Machine-translated. */
export default {
  title: 'SQL 格式化工具',
  short: '为 PostgreSQL、MySQL、SQL Server、SQLite、BigQuery 等美化 SQL',
  description: '把杂乱的 SQL 整理成易读、缩进统一的查询，支持你使用的方言：PostgreSQL、MySQL、SQL Server、Oracle、SQLite、BigQuery、Snowflake 等。',
  keywords: 'sql 格式化 sql 美化 格式化查询 postgresql mysql sql server t-sql oracle sqlite bigquery snowflake 缩进',
  underTheHood: '在后台线程中使用 sql-formatter（MIT）。它只改变空白，以及（如果你选择）关键字、类型和函数的大小写；名称、字符串和注释保持原样。它只做格式化，不检查查询是否有效，也不会执行查询。',
  input: 'SQL',
  placeholder: '粘贴 SQL，或拖入 .sql 文件…',
  dialect: '方言',
  keywordCase: '关键字',
  upper: '大写',
  lower: '小写',
  preserve: '保持原样',
  indent: '缩进',
  spaces2: '2 个空格',
  spaces4: '4 个空格',
  tabs: '制表符',
  empty: '粘贴 SQL 即可格式化。',
  cantRead: '无法按 {dialect} 读取。请检查引号和括号，或换一种方言',
  near: '附近：',
  tooSlow: '格式化耗时太长。请试试更短的 SQL。',
} as const satisfies Messages;
