import { useEffect, useState } from 'react';

/**
 * An object URL for a blob, revoked when the blob changes or the component unmounts. Client-only.
 * Created in an effect (not during render), so StrictMode's mount-unmount-mount and discarded
 * renders can't leave a revoked URL on screen or leak one that was never revoked.
 */
export function useObjectUrl(blob: Blob | null): string | null {
  const [made, setMade] = useState<{ blob: Blob; url: string } | null>(null);
  useEffect(() => {
    if (!blob) return;
    const url = URL.createObjectURL(blob);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the URL is an external resource tied to this effect's lifetime
    setMade({ blob, url });
    return () => URL.revokeObjectURL(url);
  }, [blob]);
  // Never hand out the previous blob's (already revoked) URL while the new one is being made.
  return made && made.blob === blob ? made.url : null;
}

/** Shows an image result on a checkerboard, so transparent areas are visible. */
export function BlobImage(props: { blob: Blob; alt: string; className?: string }) {
  const url = useObjectUrl(props.blob);
  return <div className={`blob-image ${props.className ?? ''}`}>{url && <img src={url} alt={props.alt} />}</div>;
}
