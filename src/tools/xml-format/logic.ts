// Only called with well-formed XML. Work on the original tags so namespace
// prefixes, quoting, entities and the XML declaration survive formatting.
const tokens = /<!--[\s\S]*?-->|<!\[CDATA\[[\s\S]*?\]\]>|<\?[\s\S]*?\?>|<(?:[^"'>]|"[^"]*"|'[^']*')*>|[^<]+/g;

export const maxLength = 256 * 1024;

type ElementFrame = { start: number; line: number; keep: boolean };

function keepText(token: string, parent?: ElementFrame) {
  if (token.startsWith('<') && !token.startsWith('<![CDATA[')) return false;
  if (parent && /[^ \r\n\t]/.test(token)) parent.keep = true;
  return true;
}

function opensElement(token: string) {
  return !/^<[!?/]/.test(token) && !token.endsWith('/>');
}

export function formatXml(source: string): string | undefined {
  const lines: string[] = [];
  const stack: ElementFrame[] = [];
  for (const match of source.matchAll(tokens)) {
    const token = match[0];
    if (token.startsWith('</')) {
      const frame = stack.pop();
      if (!frame) return undefined;
      // Keep whole text-bearing elements intact, including nested markup.
      if (frame.keep || lines.length === frame.line + 1) {
        lines.length = frame.line;
        lines.push('  '.repeat(stack.length) + source.slice(frame.start, match.index + token.length));
        continue;
      }
    } else if (keepText(token, stack.at(-1))) {
      continue;
    }
    if (stack.length > 64) return undefined;
    const indent = '  '.repeat(stack.length);
    if (opensElement(token)) {
      stack.push({ start: match.index, line: lines.length, keep: /\sxml:space\s*=/.test(token) });
    }
    lines.push(indent + token);
  }
  return lines.join('\n');
}
