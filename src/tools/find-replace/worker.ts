/// <reference lib="webworker" />
import { expose } from '../../lib/worker-rpc';
import { applyRules, type Rule } from './logic';

// Runs here so a runaway regular expression can be stopped without freezing the page.
export const api = {
  async run(args: { text: string; rules: Rule[] }) {
    return applyRules(args.text, args.rules);
  },
};

expose(api);
