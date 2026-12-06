/** Option and result types, safe to import on the page (no parser). */
export type Indent = 2 | 4;
export type LineWidth = '0' | '80' | '120';

export interface Options {
  readonly indent: Indent;
  /** Indent "- " list items under their key (true) or keep them flush with it. */
  readonly indentSeq: boolean;
  readonly sortKeys: boolean;
  /** Rewrite [a, b] and {a: 1} in block style. */
  readonly block: boolean;
  /** Drop quotes that aren't needed (keeping any that older YAML 1.1 readers rely on). */
  readonly unquote: boolean;
  /** Fold long plain strings at this width; 0 never folds. */
  readonly lineWidth: LineWidth;
}

export const errorCodes = ['BAD_INDENT', 'TAB_AS_INDENT', 'DUPLICATE_KEY', 'MISSING_CHAR', 'UNEXPECTED_TOKEN', 'BAD_DQ_ESCAPE', 'BLOCK_IN_FLOW', 'MULTILINE_IMPLICIT_KEY', 'BLOCK_AS_IMPLICIT_KEY', 'BAD_ALIAS'] as const;
export type ErrorCode = (typeof errorCodes)[number] | 'SYNTAX';

export type Warning = { readonly code: 'yaml11'; readonly line: number; readonly value: string } | { readonly code: 'commentsLost' };

export type Result =
  | { readonly ok: 'empty' }
  | { readonly ok: false; readonly code: ErrorCode; readonly line: number; readonly column: number; readonly count: number }
  | { readonly ok: true; readonly output: string; readonly documents: number; readonly unchanged: boolean; readonly warnings: readonly Warning[] };
