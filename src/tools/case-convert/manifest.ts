import { defineTool } from '../../lib/tool';

export default defineTool({
  id: 'case-convert',
  category: 'text',
  secondary: ['developer'],
  shell: 'text',
  accepts: ['text'],
  outputs: ['text'],
  related: ['word-count', 'text-diff'],
  status: 'ready',
});
