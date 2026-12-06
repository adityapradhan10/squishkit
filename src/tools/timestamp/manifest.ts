import { defineTool } from '../../lib/tool';

export default defineTool({
  id: 'timestamp',
  category: 'developer',
  shell: 'calculator',
  accepts: [],
  outputs: [],
  related: ['number-base', 'jwt-decode', 'uuid-generator'],
  status: 'ready',
});
