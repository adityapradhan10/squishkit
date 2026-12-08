import { defineTool } from '../../lib/tool';

export default defineTool({
  id: 'video-compress',
  category: 'media',
  shell: 'file',
  accepts: ['video/mp4', 'video/quicktime', 'video/webm', 'video/x-matroska'],
  outputs: ['video/mp4', 'video/webm'],
  related: ['video-trim', 'extract-audio'],
  status: 'ready',
  // The file is read a piece at a time; only the (smaller) result is held in memory.
  maxFileBytes: 2_000_000_000,
});
