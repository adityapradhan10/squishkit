import { defineTool } from '../../lib/tool';

export default defineTool({
  id: 'json-format',
  category: 'developer',
  secondary: ['data'],
  shell: 'text',
  accepts: ['json', 'text'],
  outputs: ['json'],
  related: ['jwt-decode', 'text-diff'],
  status: 'ready',
});
