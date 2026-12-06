import { defineTool } from '../../lib/tool';

export default defineTool({
  id: 'json-to-types',
  category: 'developer',
  shell: 'text',
  accepts: ['json', 'text'],
  outputs: ['text'],
  related: ['json-format', 'json-yaml'],
  status: 'ready',
});
