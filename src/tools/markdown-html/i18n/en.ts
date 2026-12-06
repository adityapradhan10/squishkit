import type { Widen } from '../../../i18n/types';

const en = {
  title: 'Markdown ⇄ HTML converter',
  short: 'Turn Markdown into clean HTML with a live preview, or HTML back into Markdown',
  description: 'Convert Markdown to HTML (with GitHub-style tables, strikethrough and task lists) and see a safe live preview, or turn HTML from a web page or email back into tidy Markdown.',
  keywords: 'markdown to html html to markdown converter md to html preview github flavored markdown tables readme convert html into md',
  underTheHood: 'Markdown is rendered by markdown-it (MIT), which follows CommonMark plus GitHub tables and strikethrough. HTML in your Markdown is shown as text unless you allow it, and javascript: links are dropped. The preview runs in a sandboxed frame that can’t run scripts or load anything from the internet. HTML becomes Markdown with turndown (MIT); scripts and styles are removed.',
  input: 'Markdown or HTML',
  placeholder: 'Paste Markdown or HTML, or drop a .md / .html file…',
  direction: 'Convert',
  auto: 'Detect',
  toHtml: 'Markdown → HTML',
  toMarkdown: 'HTML → Markdown',
  linkify: 'Turn plain web addresses into links',
  breaks: 'Treat single line breaks as breaks',
  html: 'Allow HTML inside the Markdown',
  page: 'Complete HTML page (with <head>)',
  bullet: 'List bullets',
  empty: 'Paste Markdown or HTML to convert it.',
  madeHtml: 'Markdown → HTML',
  madeMarkdown: 'HTML → Markdown',
  tooSlow: 'This took too long or ran out of memory. Try a smaller input.',
  preview: 'Preview',
  previewNote: 'Images from the web aren’t loaded here; nothing leaves your device.',
  untitled: 'Document',
} as const;

export type Messages = Widen<typeof en>;
export default en;
