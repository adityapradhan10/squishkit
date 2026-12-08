/** `x` when it belongs to the file with this id (state left over from a replaced file doesn't). */
export function forFile<T extends { readonly id: string }>(x: T | null | undefined, id: string | undefined): T | null {
  return x && x.id === id ? x : null;
}
