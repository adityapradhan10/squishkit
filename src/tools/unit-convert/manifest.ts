import { defineTool } from '../../lib/tool';

export default defineTool({
  id: 'unit-convert',
  category: 'utilities',
  shell: 'calculator',
  accepts: [],
  outputs: [],
  related: ['percentage', 'number-base', 'timestamp'],
  status: 'ready',
});
