import { defineTool } from '../../lib/tool';

export default defineTool({
  id: 'number-base',
  category: 'developer',
  secondary: ['utilities'],
  shell: 'calculator',
  accepts: [],
  outputs: [],
  related: ['base64', 'timestamp', 'hash-generate'],
  status: 'ready',
});
