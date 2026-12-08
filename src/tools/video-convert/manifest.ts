import { defineTool } from '../../lib/tool';

export default defineTool({
  id: 'video-convert',
  category: 'media',
  shell: 'file',
  accepts: ['video/mp4', 'video/quicktime', 'video/webm', 'video/x-matroska'],
  outputs: ['video/mp4', 'video/quicktime', 'video/webm', 'video/x-matroska'],
  related: ['video-compress', 'video-trim', 'extract-audio'],
  status: 'ready',
  // The file is read a piece at a time; only the result is held in memory.
  maxFileBytes: 2_000_000_000,
});
