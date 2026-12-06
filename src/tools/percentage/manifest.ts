import { defineTool } from '../../lib/tool';

export default defineTool({
  id: 'percentage',
  category: 'utilities',
  secondary: ['business'],
  shell: 'calculator',
  accepts: [],
  outputs: [],
  related: ['number-base', 'timestamp'],
  status: 'ready',
});
