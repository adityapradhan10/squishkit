import { defineTool } from '../../lib/tool';

export default defineTool({
  id: 'sql-format',
  category: 'developer',
  secondary: ['data'],
  shell: 'text',
  accepts: ['text'],
  outputs: ['text'],
  related: ['json-format', 'json-yaml', 'case-convert'],
  status: 'ready',
});
