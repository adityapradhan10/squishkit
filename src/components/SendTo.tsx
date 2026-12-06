import { createContext, useContext } from 'react';
import { Button } from 'react-aria-components';
import { putHandoff, type HandoffItem } from '../lib/handoff';
import type { SendTarget } from '../lib/registry';
import { acceptsKind, type Kind } from '../lib/tool';
import { Icon } from './Icon';

/** This tool's send targets, provided once per island (see lib/error-boundary.tsx). */
export const SendTargets = createContext<readonly SendTarget[]>([]);

export function useSendTargets(): readonly SendTarget[] {
  return useContext(SendTargets);
}

/** "Send the result to…" — offers registry tools that accept this output. */
export function SendTo(props: {
  label: string;
  targets: readonly SendTarget[];
  kind: Kind;
  items: () => HandoffItem[] | Promise<HandoffItem[]>;
}) {
  const targets = props.targets.filter((t) => acceptsKind(t.accepts, props.kind));
  if (!targets.length) return null;
  return (
    <section className="callout" aria-label={props.label}>
      <h2>{props.label}</h2>
      <ul className="send">
        {targets.map((t) => (
          <li key={t.id}>
            <Button
              onPress={async () => {
                const key = await putHandoff(await props.items());
                location.href = key ? `${t.href}?in=${key}` : t.href;
              }}
            >
              <Icon name="arrow" className="flip-rtl" />
              <span>{t.title}</span>
            </Button>
          </li>
        ))}
      </ul>
    </section>
  );
}
