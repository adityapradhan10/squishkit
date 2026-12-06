import { defineTool } from '../../lib/tool';

export default defineTool({
  id: 'pdf-merge',
  category: 'pdf',
  shell: 'file',
  accepts: ['application/pdf'],
  outputs: ['application/pdf'],
  related: ['pdf-split'],
  status: 'ready',
  maxFileBytes: 500_000_000,
});
