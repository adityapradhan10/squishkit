import { defineTool } from '../../lib/tool';

export default defineTool({
  id: 'image-metadata-view',
  category: 'images',
  secondary: ['privacy'],
  shell: 'file',
  accepts: ['image/jpeg', 'image/png', 'image/webp', 'image/avif', 'image/heic'],
  outputs: [],
  related: ['image-strip-metadata', 'image-rotate'],
  status: 'ready',
  maxFileBytes: 200_000_000,
});
