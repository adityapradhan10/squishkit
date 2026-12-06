import { defineTool } from '../../lib/tool';

export default defineTool({
  id: 'gitignore',
  category: 'developer',
  shell: 'text',
  accepts: [],
  outputs: ['text'],
  related: ['json-to-types', 'yaml-format'],
  status: 'ready',
});
