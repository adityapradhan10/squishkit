import { defineTool } from '../../lib/tool';

export default defineTool({
  id: 'jwt-decode',
  category: 'developer',
  secondary: ['privacy'],
  shell: 'text',
  accepts: ['jwt'],
  outputs: ['json'],
  related: ['json-format'],
  status: 'ready',
});
