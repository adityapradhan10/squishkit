import { defineTool } from '../../lib/tool';

export default defineTool({
  id: 'image-strip-metadata',
  category: 'images',
  secondary: ['privacy'],
  shell: 'file',
  accepts: ['image/jpeg', 'image/png', 'image/webp'],
  outputs: ['image/jpeg', 'image/png', 'image/webp'],
  related: ['image-compress', 'image-resize'],
  status: 'ready',
  maxFileBytes: 200_000_000,
});
