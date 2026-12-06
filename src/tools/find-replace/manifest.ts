import { defineTool } from '../../lib/tool';

export default defineTool({
  id: 'find-replace',
  category: 'text',
  secondary: ['developer'],
  shell: 'text',
  accepts: ['text', 'json'],
  outputs: ['text'],
  related: ['text-clean', 'case-convert', 'text-diff'],
  status: 'ready',
});
