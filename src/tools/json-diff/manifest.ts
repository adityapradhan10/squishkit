import { defineTool } from '../../lib/tool';

export default defineTool({
  id: 'json-diff',
  category: 'developer',
  shell: 'text',
  accepts: ['json', 'text'],
  outputs: ['text'],
  related: ['text-diff', 'json-format'],
  status: 'ready',
});
