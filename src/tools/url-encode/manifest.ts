import { defineTool } from '../../lib/tool';

export default defineTool({
  id: 'url-encode',
  category: 'developer',
  shell: 'text',
  accepts: ['text'],
  outputs: ['text'],
  related: ['base64', 'json-format', 'jwt-decode'],
  status: 'ready',
});
