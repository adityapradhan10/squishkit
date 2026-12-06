import { defineTool } from '../../lib/tool';

export default defineTool({
  id: 'date-diff',
  category: 'utilities',
  shell: 'calculator',
  accepts: [],
  outputs: [],
  related: ['timestamp', 'percentage', 'loan'],
  status: 'ready',
});
