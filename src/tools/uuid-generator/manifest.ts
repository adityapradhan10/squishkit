import { defineTool } from '../../lib/tool';

export default defineTool({
  id: 'uuid-generator',
  category: 'developer',
  shell: 'generator',
  accepts: [],
  outputs: ['text'],
  related: [],
  status: 'ready',
});
