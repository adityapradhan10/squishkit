/**
 * Page-level PDF operations with pdf-lib (MIT). DOM-free: runs in workers and in unit tests.
 * Pages are copied as they are (content streams untouched), so text stays selectable and nothing
 * is re-rendered.
 */
import { degrees, EncryptedPDFError, PDFDocument } from '@cantoo/pdf-lib';

export class PdfError extends Error {
  constructor(readonly code: 'encrypted' | 'corrupt' | 'empty') {
    super(code);
    this.name = 'PdfError';
  }
}

/**
 * Opens a PDF. Files that are encrypted only to restrict printing/copying (no open password) are
 * decrypted with the empty user password; files that need a password to open are rejected.
 */
export async function openPdf(bytes: Uint8Array | ArrayBuffer): Promise<PDFDocument> {
  const opts = { updateMetadata: false, throwOnInvalidObject: false } as const;
  try {
    const doc = await PDFDocument.load(bytes, opts);
    if (!doc.getPages().length) throw new PdfError('empty');
    return doc;
  } catch (err) {
    if (err instanceof PdfError) throw err;
    if (!(err instanceof EncryptedPDFError) && !/encrypt/i.test(String(err))) throw new PdfError('corrupt');
  }
  try {
    const doc = await PDFDocument.load(bytes, { ...opts, password: '' });
    doc.getPages(); // resolves the page tree (throws if decryption failed)
    return doc;
  } catch {
    throw new PdfError('encrypted');
  }
}

export function pageCount(bytes: Uint8Array | ArrayBuffer) {
  return guard(async () => (await openPdf(bytes)).getPageCount());
}

/** Any unexpected library error on a damaged file becomes PdfError('corrupt'). */
async function guard<T>(run: () => Promise<T>): Promise<T> {
  try {
    return await run();
  } catch (err) {
    throw err instanceof PdfError ? err : new PdfError('corrupt');
  }
}

const save = (doc: PDFDocument) => doc.save({ useObjectStreams: true, addDefaultPage: false });

/** Joins whole documents in order. */
export function mergePdfs(files: readonly (Uint8Array | ArrayBuffer)[], progress: (f: number) => void = () => {}): Promise<Uint8Array> {
  return guard(async () => {
    const out = await PDFDocument.create({ updateMetadata: false });
    for (const [i, bytes] of files.entries()) {
      const src = await openPdf(bytes);
      const pages = await out.copyPages(src, src.getPageIndices());
      for (const p of pages) out.addPage(p);
      progress((i + 1) / (files.length + 1));
    }
    if (!out.getPageCount()) throw new PdfError('empty');
    const result = await save(out);
    progress(1);
    return result;
  });
}

/** One new document per group of 0-based page indices, in the given order. */
export function extractGroups(
  bytes: Uint8Array | ArrayBuffer,
  groups: readonly (readonly number[])[],
  progress: (f: number) => void = () => {},
): Promise<Uint8Array[]> {
  return guard(async () => {
    const src = await openPdf(bytes);
    const n = src.getPageCount();
    const results: Uint8Array[] = [];
    for (const [i, group] of groups.entries()) {
      const indices = group.filter((x) => x >= 0 && x < n);
      if (!indices.length) throw new PdfError('empty');
      const out = await PDFDocument.create({ updateMetadata: false });
      for (const p of await out.copyPages(src, indices)) out.addPage(p);
      results.push(await save(out));
      progress((i + 1) / groups.length);
    }
    return results;
  });
}

export type QuarterTurn = 0 | 90 | 180 | 270;
/** One page of the new document: a source page (0-based) turned clockwise, or a blank page. */
export interface PlanPage {
  readonly source: number | null;
  readonly rotate: QuarterTurn;
}

const norm = (deg: number) => (((Math.round(deg / 90) * 90) % 360) + 360) % 360;

/**
 * Rebuilds a document from a page plan: any order, pages left out, extra turns, blank pages.
 * A blank page takes the shown size of the page before it (or after it, if it comes first).
 */
export function organizePdf(bytes: Uint8Array | ArrayBuffer, plan: readonly PlanPage[], progress: (f: number) => void = () => {}): Promise<Uint8Array> {
  return guard(async () => {
    if (!plan.some((p) => p.source !== null)) throw new PdfError('empty');
    const src = await openPdf(bytes);
    const n = src.getPageCount();
    const sources = plan.map((p) => p.source).filter((i): i is number => i !== null && i >= 0 && i < n);
    const out = await PDFDocument.create({ updateMetadata: false });
    const pages = await out.copyPages(src, sources);
    // Shown size of each copied source page after its new rotation.
    const shown: { w: number; h: number }[] = [];
    let k = 0;
    const placed: ({ kind: 'page'; idx: number } | { kind: 'blank' })[] = [];
    for (const step of plan) {
      if (step.source === null || step.source < 0 || step.source >= n) {
        placed.push({ kind: 'blank' });
        continue;
      }
      const page = pages[k]!;
      const angle = norm(page.getRotation().angle + step.rotate);
      page.setRotation(degrees(angle));
      const { width, height } = page.getSize();
      shown.push(angle % 180 ? { w: height, h: width } : { w: width, h: height });
      placed.push({ kind: 'page', idx: k });
      k++;
    }
    for (const [i, item] of placed.entries()) {
      if (item.kind === 'page') out.addPage(pages[item.idx]!);
      else {
        const before = placed.slice(0, i).reverse().find((p) => p.kind === 'page');
        const after = placed.slice(i + 1).find((p) => p.kind === 'page');
        const ref = (before ?? after) as { kind: 'page'; idx: number };
        const size = shown[ref.idx]!;
        out.addPage([size.w, size.h]);
      }
      progress((i + 1) / (placed.length + 1));
    }
    const result = await save(out);
    progress(1);
    return result;
  });
}
