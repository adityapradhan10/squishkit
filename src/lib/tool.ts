/**
 * The tool contract. A tool's `manifest.ts` is data only (no heavy imports) so the registry stays
 * tiny. `scripts/gen.ts` validates every manifest and generates the registry + one route per tool.
 */

export const categories = [
  'images',
  'pdf',
  'developer',
  'text',
  'utilities',
  'design',
  'media',
  'data',
  'privacy',
  'social',
  'business',
  'files',
] as const;
export type Category = (typeof categories)[number];

export type Shell = 'file' | 'text' | 'generator' | 'calculator';
export type Status = 'ready' | 'beta' | 'planned';

/**
 * What a tool can open. File tools list MIME types (sniffed from magic bytes, not trusted from the
 * file name). Text tools list content kinds detected from pasted/dropped text.
 */
export type FileKind =
  | 'image/jpeg'
  | 'image/png'
  | 'image/webp'
  | 'image/avif'
  | 'image/gif'
  | 'image/bmp'
  | 'image/heic'
  | 'image/svg+xml'
  | 'application/pdf'
  | 'application/zip'
  | 'video/mp4'
  | 'video/quicktime'
  | 'video/webm'
  | 'video/x-matroska'
  | 'audio/mpeg'
  | 'audio/wav'
  | 'audio/mp4'
  | 'audio/ogg'
  | 'audio/flac'
  | 'audio/aac'
  | 'audio/x-matroska';
export type TextKind = 'text' | 'json' | 'jwt';
/** `*` in `accepts`: any file at all, known type or not (hashing, encryption, archiving). */
export type AnyFile = '*';
export type Kind = FileKind | TextKind | AnyFile;

const textKinds: ReadonlySet<Kind> = new Set<TextKind>(['text', 'json', 'jwt']);

/** Whether a tool that accepts `accepts` can open `kind` (`null`: a file of unknown type). */
export function acceptsKind(accepts: readonly Kind[], kind: Kind | null): boolean {
  if (kind !== null && accepts.includes(kind)) return true;
  return accepts.includes('*') && (kind === null || !textKinds.has(kind));
}

/** The category whose tools are listed first for a dropped file of this kind (image tools for an image…). */
export function kindFamily(kind: Kind | undefined): Category | null {
  if (!kind) return null;
  if (kind.startsWith('image/')) return 'images';
  if (kind.startsWith('video/') || kind.startsWith('audio/')) return 'media';
  if (kind === 'application/pdf') return 'pdf';
  return kind === 'application/zip' ? 'files' : 'text';
}

export interface ToolManifest {
  /** kebab-case, stable forever: it is the URL. */
  readonly id: string;
  readonly category: Category;
  readonly secondary?: readonly Category[];
  readonly shell: Shell;
  readonly accepts: readonly Kind[];
  readonly outputs: readonly Kind[];
  /** Other tool ids shown as "related"; validated to exist. */
  readonly related: readonly string[];
  readonly status: Status;
  /** Upper bound for a single input file, in bytes. */
  readonly maxFileBytes?: number;
  /** Needs SharedArrayBuffer (COOP/COEP headers on its route). */
  readonly needsIsolation?: boolean;
}

export function defineTool<const T extends ToolManifest>(manifest: T): T {
  return manifest;
}

/** Strings every tool must provide in every locale (plus its own UI strings). */
export interface ToolMetaMessages {
  readonly title: string;
  /** One line for the directory and search results. */
  readonly short: string;
  /** Page description (meta + lead). */
  readonly description: string;
  /** Extra search words, space-separated, in that language. */
  readonly keywords: string;
  /** One or two sentences on how it works (libraries, worker…). */
  readonly underTheHood: string;
}
