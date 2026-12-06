/// <reference lib="webworker" />
import { expose } from '../../lib/worker-rpc';
import type { Options } from './logic';
import { renderMarkdown } from './render';

// markdown-it loads here, never on the page itself.
export const api = {
  async render(args: { text: string; options: Options; lang: string; title: string }) {
    return renderMarkdown(args.text, args.options, args.lang, args.title);
  },
};

expose(api);
