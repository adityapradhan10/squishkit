import { defineTool } from '../../lib/tool';

export default defineTool({
  id: 'audio-convert',
  category: 'media',
  shell: 'file',
  // Video types too: voice recordings often come in them, and the sound of a real video converts as well.
  accepts: [
    'audio/mpeg',
    'audio/mp4',
    'audio/aac',
    'audio/wav',
    'audio/flac',
    'audio/ogg',
    'audio/x-matroska',
    'video/mp4',
    'video/quicktime',
    'video/webm',
    'video/x-matroska',
  ],
  outputs: ['audio/mpeg', 'audio/wav', 'audio/flac', 'audio/ogg', 'audio/mp4'],
  related: ['extract-audio', 'video-convert'],
  status: 'ready',
  // Files are read a piece at a time; only the result is held in memory.
  maxFileBytes: 2_000_000_000,
});
