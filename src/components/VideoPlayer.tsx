import { useState } from 'react';
import { useObjectUrl } from './BlobImage';

/** The browser's own player, or `noPreview` when it can't play the file. `onVideo` receives the element (a callback ref), for seeking and reading the playhead. */
export function VideoPlayer({ file, label, noPreview, onVideo }: { file: Blob; label: string; noPreview: string; onVideo?: (el: HTMLVideoElement | null) => void }) {
  const url = useObjectUrl(file);
  const [broken, setBroken] = useState(false);
  if (broken) return <p className="field-hint">{noPreview}</p>;
  return (
    <div className="video-box">
      {url && <video ref={onVideo} src={url} controls playsInline preload="metadata" aria-label={label} onError={() => setBroken(true)} />}
    </div>
  );
}
