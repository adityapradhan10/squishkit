import { defineTool } from '../../lib/tool';

export default defineTool({
  id: 'extract-audio',
  category: 'media',
  shell: 'file',
  accepts: ['video/mp4', 'video/quicktime', 'video/webm', 'video/x-matroska'],
  outputs: ['audio/mp4', 'audio/mpeg', 'audio/ogg', 'audio/flac', 'audio/wav', 'audio/x-matroska'],
  related: ['video-trim'],
  status: 'ready',
  // The file is read a piece at a time; only the audio is held in memory.
  maxFileBytes: 2_000_000_000,
});
