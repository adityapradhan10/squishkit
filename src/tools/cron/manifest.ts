import { defineTool } from '../../lib/tool';

export default defineTool({
  id: 'cron',
  category: 'developer',
  shell: 'text',
  accepts: [],
  outputs: [],
  related: ['timestamp', 'date-diff'],
  status: 'ready',
});
