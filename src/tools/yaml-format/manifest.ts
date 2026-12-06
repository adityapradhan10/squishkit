import { defineTool } from '../../lib/tool';

export default defineTool({
  id: 'yaml-format',
  category: 'developer',
  shell: 'text',
  accepts: ['text'],
  outputs: ['text'],
  related: ['json-yaml', 'json-format'],
  status: 'ready',
});
