import { defineTool } from '../../lib/tool';

export default defineTool({
  id: 'dedupe-lines',
  category: 'text',
  secondary: ['data'],
  shell: 'text',
  accepts: ['text'],
  outputs: ['text'],
  related: ['text-clean', 'text-diff', 'word-count'],
  status: 'ready',
});
