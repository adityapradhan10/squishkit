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
  return lines.join('\n').replace(declaration, '$1UTF-8');
}

// Ignore literal markup in comments, processing instructions and CDATA.
export function hasDoctype(source: string): boolean {
  const markup = /<!--[\s\S]*?-->|<!\[CDATA\[[\s\S]*?\]\]>|<\?[\s\S]*?\?>|<!DOCTYPE\s/g;
  for (const match of source.matchAll(markup)) {
    if (match[0].startsWith('<!DOCTYPE')) return true;
  }
  return false;
}

const declaration = /^(<\?xml\s+[^?]*?\sencoding\s*=\s*["'])([a-zA-Z][\w.-]*)/;

function encoding(bytes: Uint8Array) {
  const prefix = bytes.length < 2 ? 0 : new DataView(bytes.buffer, bytes.byteOffset, 2).getUint16(0);
  if (prefix === 0xfffe || prefix === 0x3c00) return 'utf-16le';
  if (prefix === 0xfeff || prefix === 0x003c) return 'utf-16be';
  // The encoding declaration itself is ASCII in ASCII-compatible formats.
  const header = new TextDecoder().decode(bytes);
  return declaration.exec(header)?.[2] ?? 'utf-8';
}

export function decodeXml(bytes: Uint8Array): string {
  return new TextDecoder(encoding(bytes), { fatal: true }).decode(bytes);
}
