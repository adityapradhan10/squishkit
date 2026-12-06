import { defineTool } from '../../lib/tool';

export default defineTool({
  id: 'csv-sql',
  category: 'data',
  secondary: ['developer'],
  shell: 'text',
  accepts: ['text'],
  outputs: ['text'],
  related: ['csv-json', 'sql-format'],
  status: 'ready',
});
