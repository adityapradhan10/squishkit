import { defineTool } from '../../lib/tool';

export default defineTool({
  id: 'regex-test',
  category: 'developer',
  secondary: ['text'],
  shell: 'text',
  accepts: ['text'],
  outputs: ['text'],
  related: ['find-replace', 'text-extract'],
  status: 'ready',
});
