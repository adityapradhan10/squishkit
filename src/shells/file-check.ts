import { oldVideoFormat, readHead, sniffBytes } from '../lib/sniff';
import type { FileKind } from '../lib/tool';

/** Why a picked file can't be added, as the key of its message in the shell strings. */
export type FileProblem = 'errSize' | 'errEmpty' | 'errType' | 'errOldVideo' | 'errWindowsMedia';

/** Checks a picked file against a file tool's limits. `kind` is its sniffed type (null: unknown). */
export function fileProblem(size: number, kind: FileKind | null, limits: { maxFileBytes: number; accept: readonly FileKind[] }): FileProblem | null {
  if (size > limits.maxFileBytes) return 'errSize';
  if (size === 0) return 'errEmpty';
  return kind && limits.accept.includes(kind) ? null : 'errType';
}

/** The message for a file of an old format: WMV and WMA (sound only) look the same from outside, so neither is assumed. */
const oldFormatProblem = (format: string): FileProblem => (format === 'WMV' ? 'errWindowsMedia' : 'errOldVideo');

/** Reads a picked file's type and checks it. `format` names an old video format (AVI, WMV, FLV) browsers can't open, which gets its own message. */
export async function checkFile(file: Blob, limits: { maxFileBytes: number; accept: readonly FileKind[] }): Promise<{ kind: FileKind | null; problem: FileProblem | null; format: string }> {
  const head = await readHead(file);
  const kind = sniffBytes(head);
  const problem = fileProblem(file.size, kind, limits);
  const format = oldVideoFormat(head) ?? '';
  return { kind, problem: problem === 'errType' && format ? oldFormatProblem(format) : problem, format };
}

/** File name endings of the audio types. File pickers hide some audio files (.m4a, .opus) when only the type is named. */
const AUDIO_ENDINGS: Partial<Record<FileKind, string>> = {
  'audio/mpeg': '.mp3',
  'audio/mp4': '.m4a,.m4b',
  'audio/ogg': '.ogg,.oga,.opus',
  'audio/wav': '.wav',
  'audio/flac': '.flac',
  'audio/aac': '.aac',
  'audio/x-matroska': '.mka',
};

/** What a file picker should offer for these types, as an `accept` attribute. */
export function pickerTypes(accept: readonly FileKind[]): string {
  return accept.flatMap((kind) => [kind, AUDIO_ENDINGS[kind] ?? []].flat()).join(',');
}

/** Whether the action button has something to run: any file when `all` run again, otherwise one not run yet, or failed. */
export function hasWork(items: readonly { readonly status: string }[], all: boolean): boolean {
  return items.some((i) => all || i.status === 'idle' || i.status === 'failed');
}
