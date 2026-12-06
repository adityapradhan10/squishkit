import { useState } from 'react';
import { Button } from 'react-aria-components';
import { copyText, saveText } from '../lib/download';
import { formatMessage } from '../i18n/format';
import type { ShellStrings } from '../lib/shell-strings';
import type { Kind } from '../lib/tool';
import { Icon } from './Icon';
import { SendTo, useSendTargets } from './SendTo';

/** Longer output is shown cut short (a huge textarea freezes the page); copy and download get all of it. */
const SHOW_MAX = 200_000;

/** Read-only output with copy and download, and (with `send`) the tools it can be sent to. */
export function OutputText(props: {
  ui: ShellStrings;
  value: string;
  label: string;
  fileName: string;
  type?: string;
  head?: React.ReactNode;
  foot?: React.ReactNode;
  /** Offer this output to other tools, as this kind (true: plain text). */
  send?: Kind | true;
}) {
  const [copiedFor, setCopiedFor] = useState<string | null>(null);
  const targets = useSendTargets();
  const copied = copiedFor === props.value;
  const panel = (
    <div className="panel">
      <div className="panel-head">
        <span>{props.head}</span>
        <span className="actions">
          <Button
            className="btn btn-sm"
            isDisabled={!props.value}
            onPress={async () => (await copyText(props.value)) && setCopiedFor(props.value)}
          >
            <Icon name={copied ? 'check' : 'copy'} />
            <span aria-live="polite">{copied ? props.ui.common.copied : props.ui.common.copy}</span>
          </Button>
          <Button className="btn btn-sm" isDisabled={!props.value} onPress={() => saveText(props.value, props.fileName, props.type)}>
            <Icon name="download" />
            <span>{props.ui.common.download}</span>
          </Button>
        </span>
      </div>
      <textarea
        className="textarea out"
        readOnly
        value={props.value.length > SHOW_MAX ? props.value.slice(0, SHOW_MAX) : props.value}
        aria-label={props.label}
        dir="ltr"
        spellCheck={false}
        rows={Math.min(Math.max(props.value.split('\n').length + 1, 4), 24)}
      />
      {props.value.length > SHOW_MAX && (
        <p className="field-hint pad">{formatMessage(props.ui.tag, props.ui.text.truncated, { count: SHOW_MAX })}</p>
      )}
      {props.foot && <div className="panel-foot">{props.foot}</div>}
    </div>
  );
  if (!props.send || !props.value) return panel;
  const kind = props.send === true ? 'text' : props.send;
  return (
    <>
      {panel}
      <div className="step notes">
        <SendTo label={props.ui.sendTo} targets={targets} kind={kind} items={() => [{ kind: 'text', text: props.value }]} />
      </div>
    </>
  );
}
