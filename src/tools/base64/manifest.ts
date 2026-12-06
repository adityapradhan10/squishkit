import { defineTool } from '../../lib/tool';

export default defineTool({
  id: 'base64',
  category: 'developer',
  secondary: ['files'],
  shell: 'text',
  accepts: ['text', 'image/png', 'image/jpeg', 'image/webp', 'image/gif', 'image/svg+xml', 'application/pdf', 'application/zip'],
  outputs: ['text', 'image/png', 'image/jpeg', 'image/webp', 'image/gif', 'image/svg+xml', 'application/pdf', 'application/zip'],
  related: ['url-encode', 'jwt-decode', 'hash-generate'],
  maxFileBytes: 25_000_000,
  status: 'ready',
});
