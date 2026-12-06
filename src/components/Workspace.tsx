import type { ReactNode } from 'react';

/**
 * The layout every tool shares: the work itself (the image, the text, the result) in the main
 * column and a panel beside it with the settings and the action, so both stay in view. The panel
 * is sticky on wide screens and drops under the work on narrow ones. Without `side`, the main
 * column takes the whole width.
 */
export function Workspace(props: { main: ReactNode; side?: ReactNode; sideLabel?: string; footer?: ReactNode }) {
  return (
    <div className={props.side ? 'ws' : 'ws ws-solo'}>
      <div className="ws-main">{props.main}</div>
      {props.side && (
        <aside className="ws-side" aria-label={props.sideLabel}>
          {props.side}
        </aside>
      )}
      {props.footer && <div className="ws-foot-notes">{props.footer}</div>}
    </div>
  );
}

/** A titled block inside the panel. */
export function PanelSection(props: { title: ReactNode; id?: string; extra?: ReactNode; children: ReactNode }) {
  return (
    <section className="ws-sec" aria-labelledby={props.id}>
      <div className="ws-sec-h">
        <h2 id={props.id}>{props.title}</h2>
        {props.extra}
      </div>
      {props.children}
    </section>
  );
}
