/**
 * Reads each page's text layer with pdf.js (its parsing runs in pdf.js's own worker). Scanned
 * pages are pictures with no text layer, so they come back empty; there is no OCR here.
 */
import { openForView } from '../../lib/pdf/viewer';
import { pageText, type Item } from './logic';

export class NoTextError extends Error {
  constructor() {
    super('noText');
    this.name = 'NoTextError';
  }
}

export async function extractPages(file: Blob, signal: AbortSignal, progress: (f: number) => void): Promise<string[]> {
  const handle = await openForView(file);
  try {
    const { doc } = handle;
    const pages: string[] = [];
    for (let n = 1; n <= doc.numPages; n++) {
      signal.throwIfAborted();
      const page = await doc.getPage(n);
      const content = await page.getTextContent();
      const items: Item[] = [];
      for (const it of content.items) {
        if (!('str' in it)) continue;
        items.push({ str: it.str, x: it.transform[4], y: it.transform[5], width: it.width, height: it.height || Math.hypot(it.transform[2], it.transform[3]), hasEOL: it.hasEOL });
      }
      pages.push(pageText(items));
      page.cleanup();
      progress(n / doc.numPages);
    }
    if (pages.every((p) => p === '')) throw new NoTextError();
    return pages;
  } finally {
    handle.close();
  }
}
