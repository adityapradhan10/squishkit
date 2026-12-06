import { defineTool } from '../../lib/tool';

export default defineTool({
  id: 'images-to-pdf',
  category: 'pdf',
  secondary: ['images'],
  shell: 'file',
  accepts: ['image/jpeg', 'image/png', 'image/webp', 'image/avif', 'image/gif', 'image/bmp'],
  outputs: ['application/pdf'],
  related: ['pdf-merge', 'image-compress', 'image-resize'],
  status: 'ready',
  maxFileBytes: 100_000_000,
});
