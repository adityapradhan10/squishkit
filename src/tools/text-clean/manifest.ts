import { defineTool } from '../../lib/tool';

export default defineTool({
  id: 'text-clean',
  category: 'text',
  shell: 'text',
  accepts: ['text'],
  outputs: ['text'],
  related: ['case-convert', 'word-count', 'text-diff'],
  status: 'ready',
});
