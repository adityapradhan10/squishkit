import { defineTool } from '../../lib/tool';

export default defineTool({
  id: 'pdf-extract-text',
  category: 'pdf',
  secondary: ['text'],
  shell: 'file',
  accepts: ['application/pdf'],
  outputs: ['text'],
  related: ['pdf-split', 'word-count', 'text-clean'],
  status: 'ready',
  maxFileBytes: 500_000_000,
});
