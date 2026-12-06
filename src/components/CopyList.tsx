import { useState } from 'react';
import { Button } from 'react-aria-components';
import { copyText } from '../lib/download';
import type { ShellStrings } from '../lib/shell-strings';
import { Icon } from './Icon';

export interface CopyRow {
  readonly key: string;
  readonly label: string;
  readonly value: string;
  /** Code-like values are shown left-to-right in a monospace font, even in RTL pages. */
  readonly code?: boolean;
  /** Highlighted (e.g. the hash that matches the one you pasted). Say why in text elsewhere too. */
  readonly marked?: boolean;
}

/** Labelled values, each with its own copy button (case styles, hashes, number bases…). */
export function CopyList({ ui, rows, label }: { ui: ShellStrings; rows: readonly CopyRow[]; label: string }) {
  const [copied, setCopied] = useState<{ key: string; value: string } | null>(null);
  return (
    <ul className="copy-list" aria-label={label} data-testid="copy-list">
      {rows.map((r) => {
        const isCopied = copied?.key === r.key && copied.value === r.value;
        return (
          <li key={r.key} data-key={r.key} className={r.marked ? 'is-marked' : undefined}>
            <span className="copy-label">
              {r.marked && <Icon name="check" />}
              {r.label}
            </span>
            {r.code ? (
              <code dir="ltr" className="copy-value">
                {r.value}
              </code>
            ) : (
              <span dir="auto" className="copy-value">
                {r.value}
              </span>
            )}
            <Button
              className="btn btn-sm btn-ghost btn-icon"
              aria-label={`${ui.common.copy}: ${r.label}`}
              isDisabled={r.value === ''}
              onPress={async () => {
                if (await copyText(r.value)) setCopied({ key: r.key, value: r.value });
              }}
            >
              <Icon name={isCopied ? 'check' : 'copy'} />
            </Button>
          </li>
        );
      })}
    </ul>
  );
}
