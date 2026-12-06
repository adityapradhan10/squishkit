/**
 * Shared intake for every shell: files/text handed off from another tool (`?in=`), plus drops and
 * pastes anywhere on the page. While a tool page is open the tool owns drops (not the global sheet).
 */
import { useEffect, useRef } from 'react';
import { handoffKeyFromUrl, takeHandoff, type HandoffItem } from '../lib/handoff';

export function useToolInput(opts: {
  onFiles?: (files: File[], source: 'drop' | 'paste' | 'handoff') => void;
  onText?: (text: string, source: 'paste' | 'handoff') => void;
}) {
  const ref = useRef(opts);
  ref.current = opts;

  useEffect(() => {
    const root = document.documentElement;
    root.dataset['dropOwner'] = 'tool';

    const key = handoffKeyFromUrl();
    if (key)
      void takeHandoff(key).then((items: HandoffItem[]) => {
        const files = items.flatMap((i) => (i.kind === 'file' ? [new File([i.blob], i.name, { type: i.blob.type })] : []));
        const text = items.find((i) => i.kind === 'text');
        if (files.length) ref.current.onFiles?.(files, 'handoff');
        if (text && text.kind === 'text') ref.current.onText?.(text.text, 'handoff');
      });

    const onDrop = (e: DragEvent) => {
      const files = [...(e.dataTransfer?.files ?? [])];
      if (!files.length || !ref.current.onFiles) return;
      e.preventDefault();
      ref.current.onFiles(files, 'drop');
    };
    const onPaste = (e: ClipboardEvent) => {
      const t = e.target;
      if (t instanceof HTMLElement && (t.isContentEditable || /^(INPUT|TEXTAREA)$/.test(t.tagName))) return;
      const files = [...(e.clipboardData?.files ?? [])];
      if (files.length && ref.current.onFiles) {
        e.preventDefault();
        ref.current.onFiles(files, 'paste');
        return;
      }
      const text = e.clipboardData?.getData('text/plain');
      if (text && ref.current.onText) {
        e.preventDefault();
        ref.current.onText(text, 'paste');
      }
    };
    window.addEventListener('drop', onDrop);
    window.addEventListener('paste', onPaste);
    return () => {
      window.removeEventListener('drop', onDrop);
      window.removeEventListener('paste', onPaste);
      delete root.dataset['dropOwner'];
    };
  }, []);
}
