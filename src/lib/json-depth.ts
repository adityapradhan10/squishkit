/**
 * jsonc-parser and our printers recurse once per nesting level, so a few thousand `[` overflow the
 * stack. Real data is rarely more than a few dozen levels deep; past this limit we refuse early.
 */
export const MAX_JSON_DEPTH = 500;

/** Offset of the first `[` or `{` (outside strings) that goes deeper than `max`, or -1. */
export function tooDeepAt(text: string, max = MAX_JSON_DEPTH): number {
  let depth = 0;
  let inString = false;
  for (let i = 0; i < text.length; i++) {
    const c = text.charCodeAt(i);
    if (inString) {
      if (c === 92) i++; // backslash: skip the escaped character
      else if (c === 34) inString = false;
    } else if (c === 34) inString = true;
    else if (c === 91 || c === 123) {
      if (++depth > max) return i;
    } else if (c === 93 || c === 125) depth--;
  }
  return -1;
}
