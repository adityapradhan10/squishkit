import { defineTool } from '../../lib/tool';

export default defineTool({
  id: 'csv-json',
  category: 'data',
  secondary: ['developer'],
  shell: 'text',
  accepts: ['text', 'json'],
  outputs: ['text', 'json'],
  related: ['json-yaml', 'json-format'],
  status: 'ready',
});
