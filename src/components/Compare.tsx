import { useState } from 'react';
import { useObjectUrl } from './BlobImage';

/** Before/after slider for two image blobs. Keyboard: arrow keys move the split. */
export function Compare(props: { before: Blob; after: Blob; labels: { before: string; after: string; hint: string } }) {
  const [split, setSplit] = useState(50);
  const before = useObjectUrl(props.before);
  const after = useObjectUrl(props.after);
  return (
    <div className="compare" ref={(el) => el?.style.setProperty('--split', `${split}%`)}>
      {before && <img src={before} alt="" />}
      {after && <img className="after" src={after} alt="" />}
      <span className="handle" aria-hidden="true" />
      <span className="tag tag-before">{props.labels.before}</span>
      <span className="tag tag-after">{props.labels.after}</span>
      <input type="range" min={0} max={100} value={split} onChange={(e) => setSplit(Number(e.target.value))} aria-label={props.labels.hint} />
    </div>
  );
}
