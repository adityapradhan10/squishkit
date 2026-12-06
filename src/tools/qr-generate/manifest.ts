import { defineTool } from '../../lib/tool';

export default defineTool({
  id: 'qr-generate',
  category: 'utilities',
  secondary: ['social', 'business'],
  shell: 'text',
  accepts: [],
  outputs: [],
  related: ['url-encode', 'password', 'color-picker'],
  status: 'ready',
});
