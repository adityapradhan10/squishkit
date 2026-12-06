import { defineTool } from '../../lib/tool';

export default defineTool({
  id: 'markdown-html',
  category: 'text',
  secondary: ['developer'],
  shell: 'text',
  accepts: ['text'],
  outputs: ['text'],
  related: ['word-count', 'text-clean'],
  status: 'ready',
});
