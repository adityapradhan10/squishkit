/**
 * HTML → Markdown with turndown (MIT) and its GFM plugin. Turndown parses HTML with the browser's
 * DOMParser, which never runs scripts or loads images; this module is loaded only when needed.
 */
import TurndownService from 'turndown';
import { gfm } from 'turndown-plugin-gfm';
import type { Options } from './logic';

export function toMarkdown(html: string, o: Pick<Options, 'bullet'>): string {
  const service = new TurndownService({ headingStyle: 'atx', codeBlockStyle: 'fenced', bulletListMarker: o.bullet, emDelimiter: '*', strongDelimiter: '**', hr: '---' });
  service.use(gfm);
  // Turndown pads bullets to four columns ("-   item"); write "- item" and "1. item" instead,
  // indenting continuation lines to match so nested lists stay nested.
  service.addRule('listItem', {
    filter: 'li',
    replacement(content, node) {
      const parent = node.parentNode as HTMLElement | null;
      let prefix = `${o.bullet} `;
      if (parent?.nodeName === 'OL') {
        const start = Number(parent.getAttribute('start') ?? 1);
        prefix = `${(Number.isFinite(start) ? start : 1) + Array.prototype.indexOf.call(parent.children, node)}. `;
      }
      const body = content.replace(/^\n+/, '').replace(/\n+$/, '\n').replace(/\n(?=[^\n])/g, `\n${' '.repeat(prefix.length)}`);
      return prefix + body + (node.nextSibling && !body.endsWith('\n') ? '\n' : '');
    },
  });
  service.remove(['script', 'style', 'noscript', 'template', 'head', 'title', 'meta', 'link']);
  return `${service.turndown(html).trim()}\n`;
}

