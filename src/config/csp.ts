/**
 * The network fence. Shared by the Astro `<meta>` CSP and the `_headers` file (kept by hand; a unit
 * test asserts it matches `headerCsp` exactly). Only same-origin requests are possible.
 */
export const cspDirectives = [
  "default-src 'self'",
  "connect-src 'self'",
  "img-src 'self' blob: data:",
  "media-src 'self' blob:",
  "font-src 'self'",
  "worker-src 'self' blob:",
  "manifest-src 'self'",
  "object-src 'none'",
  "base-uri 'none'",
  "form-action 'none'",
] as const satisfies readonly `${string}-${string}`[];

/** The full header CSP. `frame-ancestors` only works as a header, never in `<meta>`. */
export const headerCsp = [
  ...cspDirectives,
  "script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval'",
  "style-src 'self' 'unsafe-inline'",
  "frame-ancestors 'none'",
].join('; ');
