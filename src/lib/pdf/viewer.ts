/**
 * pdf.js (Apache-2.0) for rendering pages in the page. Loaded on demand by the tools that show
 * thumbnails; its data files (fonts, CMaps, WASM decoders) are self-hosted under /vendor/pdfjs/
 * (copied by scripts/vendor.ts). PDF scripting is never enabled.
 */
import type * as Pdfjs from 'pdfjs-dist';

let lib: Promise<typeof Pdfjs> | null = null;

function loadPdfjs() {
  lib ??= Promise.all([import('pdfjs-dist'), import('pdfjs-dist/build/pdf.worker.min.mjs?url')]).then(([pdfjs, worker]) => {
    pdfjs.GlobalWorkerOptions.workerSrc = worker.default;
    return pdfjs;
  });
  return lib;
}

export type ViewDoc = Pdfjs.PDFDocumentProxy;

export class ViewError extends Error {
  constructor(readonly code: 'encrypted' | 'corrupt') {
    super(code);
    this.name = 'ViewError';
  }
}

/** An open document; `close()` stops pdf.js's worker for it and frees memory. */
export interface ViewHandle {
  readonly doc: ViewDoc;
  close(): void;
}

export async function openForView(file: Blob): Promise<ViewHandle> {
  const pdfjs = await loadPdfjs();
  const base = '/vendor/pdfjs/';
  // pdf.js transfers `data` to its worker, so it gets its own copy.
  const task = pdfjs.getDocument({
    data: new Uint8Array(await file.arrayBuffer()),
    wasmUrl: `${base}wasm/`,
    standardFontDataUrl: `${base}standard_fonts/`,
    cMapUrl: `${base}cmaps/`,
    cMapPacked: true,
    iccUrl: `${base}iccs/`,
    enableXfa: false,
    verbosity: 0,
  });
  try {
    const doc = await task.promise;
    return { doc, close: () => void task.destroy() };
  } catch (err) {
    void task.destroy();
    throw new ViewError(err instanceof Error && err.name === 'PasswordException' ? 'encrypted' : 'corrupt');
  }
}

/** Renders one page into a canvas, `cssWidth` pixels wide (sharp on high-DPI screens). */
export async function renderPage(doc: ViewDoc, index: number, canvas: HTMLCanvasElement, cssWidth: number) {
  const page = await doc.getPage(index + 1);
  const base = page.getViewport({ scale: 1 });
  const scale = (cssWidth / base.width) * Math.min(2, globalThis.devicePixelRatio || 1);
  const viewport = page.getViewport({ scale });
  canvas.width = Math.ceil(viewport.width);
  canvas.height = Math.ceil(viewport.height);
  await page.render({ canvas, viewport }).promise;
  page.cleanup();
}
