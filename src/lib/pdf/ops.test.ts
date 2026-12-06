import { readFileSync } from 'node:fs';
import { PDFDocument } from '@cantoo/pdf-lib';
import { describe, expect, it } from 'vitest';
import { extractGroups, mergePdfs, organizePdf, pageCount, PdfError } from './ops';

const load = (name: string) => new Uint8Array(readFileSync(new URL(`./fixtures/${name}`, import.meta.url)));
const sizes = async (bytes: Uint8Array) => (await PDFDocument.load(bytes)).getPages().map((p) => [p.getWidth(), p.getHeight()]);

describe('mergePdfs', () => {
  it('joins documents in order and keeps page sizes', async () => {
    const out = await mergePdfs([load('letters.pdf'), load('numbers.pdf')]);
    expect(await sizes(out)).toEqual([[300, 400], [300, 400], [300, 400], [400, 300], [400, 300]]);
    expect(await sizes(await mergePdfs([load('numbers.pdf'), load('letters.pdf')]))).toEqual([[400, 300], [400, 300], [300, 400], [300, 400], [300, 400]]);
  });

  it('does not carry over or add document metadata', async () => {
    const doc = await PDFDocument.load(await mergePdfs([load('letters.pdf')]), { updateMetadata: false });
    expect(doc.getTitle()).toBeUndefined();
    expect(doc.getProducer()).toBeUndefined();
  });

  it('reports progress', async () => {
    const seen: number[] = [];
    await mergePdfs([load('letters.pdf'), load('numbers.pdf')], (f) => seen.push(f));
    expect(seen.at(-1)).toBe(1);
    expect(seen).toEqual([...seen].sort());
  });

  it('opens restricted PDFs but rejects password-protected and broken ones', async () => {
    expect(await pageCount(load('restricted.pdf'))).toBe(2);
    const merged = await mergePdfs([load('restricted.pdf'), load('letters.pdf')]);
    expect((await sizes(merged)).length).toBe(5);
    await expect(mergePdfs([load('locked.pdf')])).rejects.toMatchObject({ code: 'encrypted' });
    await expect(mergePdfs([new TextEncoder().encode('%PDF-1.7 nonsense')])).rejects.toBeInstanceOf(PdfError);
    await expect(mergePdfs([])).rejects.toMatchObject({ code: 'empty' });
  });
});

describe('extractGroups', () => {
  it('makes one document per group, pages in the given order', async () => {
    const [a, b] = await extractGroups(load('numbers.pdf'), [[1, 0], [1]]);
    expect((await sizes(a!)).length).toBe(2);
    expect((await sizes(b!)).length).toBe(1);
  });

  it('rejects empty or out-of-range groups', async () => {
    await expect(extractGroups(load('letters.pdf'), [[7]])).rejects.toMatchObject({ code: 'empty' });
  });
});

describe('organizePdf', () => {
  /** Page texts via pdf.js, to check the order really changed. */
  async function texts(bytes: Uint8Array): Promise<string[]> {
    const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs');
    const doc = await pdfjs.getDocument({ data: bytes.slice(), verbosity: 0 }).promise;
    const out: string[] = [];
    for (let n = 1; n <= doc.numPages; n++) {
      const c = await (await doc.getPage(n)).getTextContent();
      out.push(c.items.map((i) => ('str' in i ? i.str : '')).join(''));
    }
    await doc.cleanup();
    return out;
  }
  const rotations = async (bytes: Uint8Array) => (await PDFDocument.load(bytes)).getPages().map((p) => p.getRotation().angle);

  it('reorders, drops, rotates and inserts blank pages', async () => {
    const out = await organizePdf(load('letters.pdf'), [
      { source: 2, rotate: 0 },
      { source: null, rotate: 0 },
      { source: 0, rotate: 90 },
    ]);
    expect(await texts(out)).toEqual(['A3', '', 'A1']);
    expect(await rotations(out)).toEqual([0, 0, 90]);
    expect(await sizes(out)).toEqual([[300, 400], [300, 400], [300, 400]]);
  });

  it('blank pages take the shown size of their neighbour, and turns add up', async () => {
    const turned = await organizePdf(load('letters.pdf'), [{ source: 0, rotate: 270 }]);
    expect(await rotations(turned)).toEqual([270]);
    const again = await organizePdf(turned, [
      { source: null, rotate: 0 },
      { source: 0, rotate: 180 },
    ]);
    expect(await rotations(again)).toEqual([0, 90]);
    expect(await sizes(again)).toEqual([[400, 300], [300, 400]]); // 90° portrait page shows landscape
  });

  it('rejects a plan without pages, and locked files', async () => {
    await expect(organizePdf(load('letters.pdf'), [])).rejects.toMatchObject({ code: 'empty' });
    await expect(organizePdf(load('letters.pdf'), [{ source: null, rotate: 0 }])).rejects.toMatchObject({ code: 'empty' });
    await expect(organizePdf(load('locked.pdf'), [{ source: 0, rotate: 0 }])).rejects.toMatchObject({ code: 'encrypted' });
  });
});
