import { defineTool } from '../../lib/tool';

export default defineTool({
  id: 'word-count',
  category: 'text',
  shell: 'text',
  accepts: ['text'],
  outputs: [],
  related: ['text-diff'],
  status: 'ready',
});
