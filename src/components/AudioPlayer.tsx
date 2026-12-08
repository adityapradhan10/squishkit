import { useState } from 'react';
import { useObjectUrl } from './BlobImage';

/** The browser's own audio player, or `noPreview` when it can't play the file. */
export function AudioPlayer({ file, label, noPreview }: { file: Blob; label: string; noPreview: string }) {
  const url = useObjectUrl(file);
  const [broken, setBroken] = useState<Blob | null>(null);
  if (broken === file) return <p className="field-hint">{noPreview}</p>;
  return <div className="audio-box">{url && <audio src={url} controls preload="metadata" aria-label={label} onError={() => setBroken(file)} />}</div>;
}
