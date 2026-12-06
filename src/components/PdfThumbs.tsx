import { useEffect, useRef, useState } from 'react';
import { formatMessage } from '../i18n/format';
import { openForView, renderPage, ViewError, type ViewDoc, type ViewHandle } from '../lib/pdf/viewer';

export interface PdfThumbsLabels {
  /** "Page {n}" */
  page: string;
  loading: string;
  encrypted: string;
  corrupt: string;
}

/**
 * Page thumbnails for one PDF. Pages render lazily as they scroll into view. With `selected`
 * and `onToggle`, thumbnails are toggle buttons (aria-pressed).
 */
export function PdfThumbs(props: {
  file: Blob;
  tag: string;
  labels: PdfThumbsLabels;
  selected?: ReadonlySet<number>;
  onToggle?: (index: number, range: boolean) => void;
  onLoad?: (pages: number) => void;
}) {
  const { doc, error } = usePdfDoc(props.file, props.onLoad);

  if (error) return <p className="err-msg">{props.labels[error]}</p>;
  if (!doc) return <p className="field-hint">{props.labels.loading}</p>;
  return (
    <ul className="thumbs" role="list">
      {Array.from({ length: doc.numPages }, (_, i) => (
        <Thumb key={i} doc={doc} index={i} label={formatMessage(props.tag, props.labels.page, { n: i + 1 })} selected={props.selected?.has(i)} onToggle={props.onToggle} />
      ))}
    </ul>
  );
}

/** Opens a PDF for viewing while mounted (pdf.js loads on first use). */
export function usePdfDoc(file: Blob, onLoad?: (pages: number) => void) {
  const [doc, setDoc] = useState<ViewDoc | null>(null);
  const [error, setError] = useState<'encrypted' | 'corrupt' | null>(null);
  const loaded = useRef(onLoad);
  useEffect(() => {
    loaded.current = onLoad;
  });
  useEffect(() => {
    let alive = true;
    let opened: ViewHandle | null = null;
    openForView(file).then(
      (h) => {
        opened = h;
        if (!alive) return h.close();
        setDoc(h.doc);
        loaded.current?.(h.doc.numPages);
      },
      (err: unknown) => alive && setError(err instanceof ViewError ? err.code : 'corrupt'),
    );
    return () => {
      alive = false;
      opened?.close();
    };
  }, [file]);
  return { doc, error };
}

/** One page drawn into a canvas when it scrolls near the viewport. */
export function PageCanvas(p: { doc: ViewDoc; index: number; className?: string; style?: React.CSSProperties }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    let done = false;
    const io = new IntersectionObserver(
      (entries) => {
        if (done || !entries.some((e) => e.isIntersecting)) return;
        done = true;
        io.disconnect();
        renderPage(p.doc, p.index, el, 140).catch(() => el.classList.add('thumb-failed'));
      },
      { rootMargin: '400px' },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [p.doc, p.index]);
  // Pages are drawn left to right whatever the page language (canvas text inherits `direction`).
  return <canvas ref={canvas} dir="ltr" aria-hidden="true" {...(p.className && { className: p.className })} {...(p.style && { style: p.style })} />;
}

function Thumb(p: { doc: ViewDoc; index: number; label: string; selected?: boolean | undefined; onToggle?: ((index: number, range: boolean) => void) | undefined }) {
  const body = (
    <>
      <PageCanvas doc={p.doc} index={p.index} />
      <span className="thumb-n">{p.label}</span>
    </>
  );
  return (
    <li className="thumb">
      {p.onToggle ? (
        <button type="button" aria-pressed={!!p.selected} onClick={(e) => p.onToggle?.(p.index, e.shiftKey)}>
          {body}
        </button>
      ) : (
        <div>{body}</div>
      )}
    </li>
  );
}
