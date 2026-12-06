import { defineTool } from '../../lib/tool';

export default defineTool({
  id: 'pdf-organize',
  category: 'pdf',
  shell: 'file',
  accepts: ['application/pdf'],
  outputs: ['application/pdf'],
  related: ['pdf-merge', 'pdf-split', 'images-to-pdf'],
  status: 'ready',
  maxFileBytes: 500_000_000,
});
