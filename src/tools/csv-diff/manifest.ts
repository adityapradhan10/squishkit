import { defineTool } from '../../lib/tool';

export default defineTool({
  id: 'csv-diff',
  category: 'data',
  shell: 'text',
  accepts: ['text'],
  outputs: [],
  related: ['csv-json', 'csv-sql', 'text-diff'],
  status: 'ready',
});
