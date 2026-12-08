/** A video tool's work area: the picked video in the browser's own player, above its details. Reads them once per file. */
import { useFileProbe } from '../lib/use-file-probe';
import { KeyValues } from './KeyValues';
import { VideoPlayer } from './VideoPlayer';

/** What reading the picked file gave: its details, or why it can't be used. */
export type Loaded<P, Code extends string> = { readonly id: string } & ({ readonly probe: P; readonly error?: never } | { readonly error: Code; readonly probe?: never });

interface VideoStageProps<P, Code extends string> {
  readonly input: { readonly id: string; readonly file: File };
  readonly t: { readonly loading: string; readonly noPreview: string; readonly errors: Readonly<Record<Code, string>> };
  readonly loaded: Loaded<P, Code> | null;
  facts(probe: P): readonly (readonly [name: string, value: string])[];
  read(args: { key: string; file: Blob }, opts: { signal: AbortSignal }): Promise<P>;
  codeOf(err: unknown): Code;
  onLoad(l: Loaded<P, Code>): void;
}

export function VideoStage<P, Code extends string>({ input, t, loaded, facts, read, codeOf, onLoad }: VideoStageProps<P, Code>) {
  useFileProbe(input, read, {
    done: (id, _file, probe) => onLoad({ id, probe }),
    failed: (id, _file, err) => onLoad({ id, error: codeOf(err) }),
  });
  if (loaded?.error) return <p className="err-msg" role="alert">{t.errors[loaded.error]}</p>;
  if (!loaded?.probe) return <p className="field-hint" aria-live="polite">{t.loading}</p>;
  return (
    <div className="video-stage">
      <VideoPlayer file={input.file} label={input.file.name} noPreview={t.noPreview} />
      <KeyValues rows={facts(loaded.probe)} />
    </div>
  );
}
