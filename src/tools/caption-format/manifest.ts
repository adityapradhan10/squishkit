import { defineTool } from '../../lib/tool';

export default defineTool({
  id: 'caption-format',
  category: 'social',
  secondary: ['text'],
  shell: 'text',
  accepts: ['text'],
  outputs: ['text'],
  related: ['word-count', 'text-clean', 'case-convert'],
  status: 'ready',
});
