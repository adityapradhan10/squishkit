import { defineTool } from '../../lib/tool';

export default defineTool({
  id: 'hash-generate',
  category: 'developer',
  secondary: ['files', 'privacy'],
  shell: 'text',
  accepts: ['text', '*'],
  outputs: ['text'],
  related: ['base64', 'number-base', 'uuid-generator'],
  status: 'ready',
});
