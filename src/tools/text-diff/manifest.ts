import { defineTool } from '../../lib/tool';

export default defineTool({
  id: 'text-diff',
  category: 'text',
  secondary: ['developer'],
  shell: 'text',
  accepts: ['text', 'json'],
  outputs: [],
  related: ['word-count', 'json-format'],
  status: 'ready',
});
