/** Name of the merged file: the first file's name plus "-merged", or "merged.pdf". */
export function mergedName(names: readonly string[]): string {
  const first = names[0];
  if (!first) return 'merged.pdf';
  const base = first.replace(/\.pdf$/i, '').trim();
  return `${base || 'merged'}-merged.pdf`;
}
