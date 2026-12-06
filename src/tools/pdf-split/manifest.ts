import { defineTool } from '../../lib/tool';

export default defineTool({
  id: 'pdf-split',
  category: 'pdf',
  shell: 'file',
  accepts: ['application/pdf'],
  outputs: ['application/pdf'],
  related: ['pdf-merge'],
  status: 'ready',
  maxFileBytes: 500_000_000,
});
