import { defineTool } from '../../lib/tool';

export default defineTool({
  id: 'url-parse',
  category: 'developer',
  shell: 'text',
  accepts: ['text'],
  outputs: ['text'],
  related: ['url-encode', 'base64'],
  status: 'ready',
});
