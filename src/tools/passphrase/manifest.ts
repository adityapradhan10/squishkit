import { defineTool } from '../../lib/tool';

export default defineTool({
  id: 'passphrase',
  category: 'privacy',
  shell: 'generator',
  accepts: [],
  outputs: ['text'],
  related: ['password', 'hash-generate'],
  status: 'ready',
});
