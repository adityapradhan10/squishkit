/** Markdown → HTML with markdown-it (MIT): CommonMark plus GitHub tables and strikethrough. Runs in the worker. */
import MarkdownIt from 'markdown-it';
import { firstHeading, wrapPage, type Options } from './logic';

export function toHtml(markdown: string, o: Pick<Options, 'html' | 'breaks' | 'linkify'>): string {
  const md = new MarkdownIt({ html: o.html, breaks: o.breaks, linkify: o.linkify, typographer: false });
  return md.render(markdown);
}

/** Markdown → HTML, as a page if asked; `body` is what the preview shows. */
export function renderMarkdown(text: string, o: Options, lang: string, fallbackTitle: string): { output: string; body: string } {
  const body = toHtml(text, o);
  return { output: o.page ? wrapPage(body, firstHeading(text) ?? fallbackTitle, lang) : body, body };
}
