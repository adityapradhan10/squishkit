import { defineTool } from '../../lib/tool';

export default defineTool({
  id: 'image-compress',
  category: 'images',
  shell: 'file',
  accepts: ['image/jpeg', 'image/png', 'image/webp', 'image/avif'],
  outputs: ['image/jpeg', 'image/png', 'image/webp', 'image/avif'],
  related: ['image-resize', 'image-strip-metadata'],
  status: 'ready',
  maxFileBytes: 100_000_000,
});
