/**
 * Text shell: one or two input editors → live output. Text files can be dropped anywhere on the
 * page or opened with the button; text handed off from another tool fills the first input.
 * Laid out as a workspace: input and output in the main column, settings in the panel beside them
 * (light work, so the output follows every keystroke and there is no action button). A single
 * input without settings sits beside its output instead.
 */
import { useDeferredValue, useId, useMemo, useRef, useState, type ReactNode } from 'react';
import { Button, FileTrigger } from 'react-aria-components';
import { Icon } from '../components/Icon';
import { PanelSection, Workspace } from '../components/Workspace';
import { formatMessage } from '../i18n/format';
import { formatBytes } from '../lib/format';
import type { ShellStrings } from '../lib/shell-strings';
import { useToolInput } from './useToolInput';

export interface TextInputSpec {
  readonly label: string;
  readonly placeholder?: string;
  /** Shown by "Try an example". */
  readonly example?: string;
  /** e.g. "application/json,.json,.txt" */
  readonly accept?: string;
  readonly rows?: number;
  /** Files larger than this are refused before they are read. Default and upper bound: 50 MB. */
  readonly maxBytes?: number;
  /** Decode formats with their own character encoding after the size check. */
  readonly readText?: (file: File) => Promise<string>;
}

export interface TextShellProps {
  ui: ShellStrings;
  inputs: readonly [TextInputSpec] | readonly [TextInputSpec, TextInputSpec];
  options?: ReactNode;
  /** Renders the result for the current (deferred) inputs. */
  children: (values: readonly string[]) => ReactNode;
  /** Optional heading over the output. */
  outputLabel?: string;
  /** Lets the tool take a file itself (e.g. to read its bytes); return true when it did. */
  onFile?: (file: File) => boolean;
}

const MAX_TEXT_BYTES = 50_000_000;

/** The size limit a file of `size` bytes exceeds for this input, or null when it fits. */
function exceededLimit(size: number, spec?: TextInputSpec): number | null {
  const max = Math.min(spec?.maxBytes ?? MAX_TEXT_BYTES, MAX_TEXT_BYTES);
  return size > max ? max : null;
}

/** Characters as people count them (code points: an emoji is one, not two UTF-16 units). */
function codePoints(s: string): number {
  let n = s.length;
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    if (c >= 0xdc00 && c <= 0xdfff && i > 0) {
      const p = s.charCodeAt(i - 1);
      if (p >= 0xd800 && p <= 0xdbff) n--;
    }
  }
  return n;
}

function readText(file: File, spec?: TextInputSpec) {
  return spec?.readText ? spec.readText(file) : file.text();
}

export function TextShell({ ui, inputs, options, children, outputLabel, onFile }: TextShellProps) {
  const [values, setValues] = useState<string[]>(() => inputs.map(() => ''));
  const deferred = useDeferredValue(values);
  const [error, setError] = useState<string | null>(null);
  const ids = [useId(), useId()];
  const refs = [useRef<HTMLTextAreaElement>(null), useRef<HTMLTextAreaElement>(null)];

  // Counted once per change, without copying the text (spreading a 50 MB string into an array of
  // characters took seconds and over a gigabyte on every key).
  const counts = useMemo(() => values.map(codePoints), [values]);
  const set = (i: number, v: string) => setValues((prev) => prev.map((x, j) => (j === i ? v : x)));
  const firstEmpty = () =>
    Math.max(
      0,
      values.findIndex((v) => v === ''),
    );

  const readFile = async (file: File, i: number) => {
    if (onFile?.(file)) {
      setError(null);
      return;
    }
    const limit = exceededLimit(file.size, inputs[i]);
    if (limit !== null) {
      setError(formatMessage(ui.tag, ui.file.errSize, { name: file.name, size: formatBytes(limit, ui.tag) }));
      return;
    }
    try {
      set(i, await readText(file, inputs[i]));
      setError(null);
    } catch {
      setError(formatMessage(ui.tag, ui.file.errRead, { name: file.name }));
    }
  };

  useToolInput({
    onFiles: (files) => {
      let i = firstEmpty();
      for (const f of files.slice(0, inputs.length)) void readFile(f, i++ % inputs.length);
    },
    onText: (text) => set(firstEmpty(), text),
  });

  const main = (
    <div className={inputs.length === 1 && !options ? 'io' : 'io io-stack'}>
      <section aria-labelledby="h-input">
        <h2 id="h-input" className="sr-only">
          {ui.text.input}
        </h2>
        <div className={inputs.length === 2 ? 'text-pair' : 'form'}>
          {inputs.map((spec, i) => (
            <div className="field" key={i}>
              <div className="field-label">
                <label htmlFor={ids[i]}>{spec.label}</label>
                <span className="actions">
                  {spec.example !== undefined && (
                    <Button className="btn btn-sm btn-ghost" onPress={() => set(i, spec.example ?? '')}>
                      {ui.common.tryExample}
                    </Button>
                  )}
                  <FileTrigger
                    acceptedFileTypes={spec.accept ? spec.accept.split(',') : []}
                    onSelect={(fl) => fl?.[0] && void readFile(fl[0], i)}
                  >
                    <Button className="btn btn-sm btn-ghost">
                      <Icon name="upload" />
                      <span>{ui.file.chooseButton}</span>
                    </Button>
                  </FileTrigger>
                  {values[i] !== '' && (
                    <Button
                      className="btn btn-sm btn-ghost"
                      onPress={() => {
                        set(i, '');
                        refs[i]?.current?.focus();
                      }}
                    >
                      {ui.common.clear}
                    </Button>
                  )}
                </span>
              </div>
              <textarea
                ref={refs[i]}
                id={ids[i]}
                className="textarea"
                rows={spec.rows ?? 10}
                spellCheck={false}
                autoCapitalize="off"
                autoComplete="off"
                dir="auto"
                placeholder={spec.placeholder}
                value={values[i]}
                onChange={(e) => set(i, e.target.value)}
              />
              <span className="field-hint">{formatMessage(ui.tag, ui.text.chars, { count: counts[i] ?? 0 })}</span>
            </div>
          ))}
        </div>
        {error && (
          <p className="status status-err" role="alert">
            {error}
          </p>
        )}
      </section>
      <section aria-labelledby="h-output">
        <h2 id="h-output" className="ws-h">
          {outputLabel ?? ui.text.output}
        </h2>
        {children(deferred)}
      </section>
    </div>
  );
  const side = options ? (
    <div className="ws-scroll">
      <PanelSection id="h-options" title={ui.file.settings}>
        <div className="form">{options}</div>
      </PanelSection>
    </div>
  ) : undefined;
  return <Workspace main={main} side={side} sideLabel={ui.file.settings} />;
}
