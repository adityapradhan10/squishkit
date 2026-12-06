import { defineTool } from '../../lib/tool';

export default defineTool({
  id: 'image-rotate',
  category: 'images',
  shell: 'file',
  accepts: ['image/jpeg', 'image/png', 'image/webp', 'image/avif', 'image/gif', 'image/bmp'],
  outputs: ['image/jpeg', 'image/png', 'image/webp', 'image/avif'],
  related: ['image-crop', 'image-resize'],
  status: 'ready',
  maxFileBytes: 100_000_000,
});
