import { defineTool } from '../../lib/tool';

export default defineTool({
  id: 'text-redact',
  category: 'privacy',
  secondary: ['text'],
  shell: 'text',
  accepts: ['text', 'json'],
  outputs: ['text'],
  related: ['text-extract', 'find-replace', 'image-strip-metadata'],
  status: 'ready',
});
