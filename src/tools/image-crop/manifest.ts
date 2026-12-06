import { defineTool } from '../../lib/tool';

export default defineTool({
  id: 'image-crop',
  category: 'images',
  shell: 'file',
  accepts: ['image/jpeg', 'image/png', 'image/webp', 'image/avif', 'image/gif', 'image/bmp'],
  outputs: ['image/jpeg', 'image/png', 'image/webp', 'image/avif'],
  related: ['image-resize', 'image-rotate'],
  status: 'ready',
  maxFileBytes: 100_000_000,
});
