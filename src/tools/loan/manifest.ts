import { defineTool } from '../../lib/tool';

export default defineTool({
  id: 'loan',
  category: 'business',
  secondary: ['utilities'],
  shell: 'calculator',
  accepts: [],
  outputs: [],
  related: ['percentage', 'margin'],
  status: 'ready',
});
