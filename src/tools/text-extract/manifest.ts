import { defineTool } from '../../lib/tool';

export default defineTool({
  id: 'text-extract',
  category: 'text',
  secondary: ['data'],
  shell: 'text',
  accepts: ['text', 'json'],
  outputs: ['text'],
  related: ['dedupe-lines', 'find-replace', 'text-clean'],
  status: 'ready',
});
