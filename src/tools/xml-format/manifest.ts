import { defineTool } from '../../lib/tool';

export default defineTool({
  id: 'xml-format',
  category: 'developer',
  shell: 'text',
  accepts: ['text'],
  outputs: ['text'],
  related: ['json-format', 'yaml-format'],
  status: 'ready',
});
