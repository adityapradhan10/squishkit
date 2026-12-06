import { defineTool } from '../../lib/tool';

export default defineTool({
  id: 'vat',
  category: 'business',
  shell: 'calculator',
  accepts: [],
  outputs: [],
  related: ['margin', 'percentage'],
  status: 'ready',
});
