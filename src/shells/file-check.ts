import type { FileKind } from '../lib/tool';

/** Why a picked file can't be added, as the key of its message in the shell strings. */
export type FileProblem = 'errSize' | 'errEmpty' | 'errType';

/** Checks a picked file against a file tool's limits. `kind` is its sniffed type (null: unknown). */
export function fileProblem(size: number, kind: FileKind | null, limits: { maxFileBytes: number; accept: readonly FileKind[] }): FileProblem | null {
  if (size > limits.maxFileBytes) return 'errSize';
  if (size === 0) return 'errEmpty';
  return kind && limits.accept.includes(kind) ? null : 'errType';
}

/** Whether the action button has something to run: any file when `all` run again, otherwise one not run yet, or failed. */
export function hasWork(items: readonly { readonly status: string }[], all: boolean): boolean {
  return items.some((i) => all || i.status === 'idle' || i.status === 'failed');
}
