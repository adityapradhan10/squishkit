/**
 * Array helpers that stay safe on huge inputs. `Math.max(...list)` and `push(...list)` pass every
 * item as a function argument and overflow the stack at a few hundred thousand items (a big CSV).
 */

/** The largest `f(item)`, or `empty` for an empty list. */
export function maxOf<T>(items: readonly T[], f: (item: T) => number, empty = 0): number {
  let max = -Infinity;
  for (const it of items) {
    const v = f(it);
    if (v > max) max = v;
  }
  return items.length ? max : empty;
}

/** Appends every item of `items` to `out`. */
export function pushAll<T>(out: T[], items: readonly T[]): void {
  for (const it of items) out.push(it);
}
