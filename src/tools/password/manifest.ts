import { defineTool } from '../../lib/tool';

export default defineTool({
  id: 'password',
  category: 'privacy',
  shell: 'generator',
  accepts: [],
  outputs: ['text'],
  related: ['passphrase', 'hash-generate', 'uuid-generator'],
  status: 'ready',
});
