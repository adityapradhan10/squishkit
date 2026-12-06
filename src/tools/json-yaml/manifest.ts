import { defineTool } from '../../lib/tool';

export default defineTool({
  id: 'json-yaml',
  category: 'developer',
  secondary: ['data'],
  shell: 'text',
  accepts: ['text', 'json'],
  outputs: ['text', 'json'],
  related: ['json-format', 'base64'],
  status: 'ready',
});
