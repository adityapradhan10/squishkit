import { useMemo, useRef, useState } from 'react';
import { Icon } from '../../components/Icon';
import { Check } from '../../components/controls';
import { formatMessage } from '../../i18n/format';
import { formatList } from '../../lib/format';
import type { ToolIslandProps } from '../../lib/registry';
import { WorkerError, createClient } from '../../lib/worker-rpc';
import { FileShell, type InputFile } from '../../shells/FileShell';
import type { Messages } from './i18n/en';
import { DEFAULTS, type Block, type Report, type StripOptions } from './logic';
import manifest from './manifest';
import type { api } from './worker';
import './styles.css';

const worker = createClient<typeof api>(() => new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' }));

/** Blocks that were removed (not kept by an option), in a stable order. */
function removedBlocks(r: Report, o: StripOptions): Block[] {
  return r.found.filter((b) => !(b === 'icc' && o.keepIcc));
}

/** EXIF dates have no time zone: show them as written, formatted for the locale. */
function formatExifDate(s: string, tag: string) {
  const m = /^(\d{4}):(\d{2}):(\d{2})(?: (\d{2}):(\d{2}))?/.exec(s);
  if (!m) return s;
  const d = new Date(Date.UTC(+m[1]!, +m[2]! - 1, +m[3]!, +(m[4] ?? 0), +(m[5] ?? 0)));
  if (Number.isNaN(d.getTime())) return s;
  return new Intl.DateTimeFormat(tag, { dateStyle: 'long', ...(m[4] && { timeStyle: 'short' }), timeZone: 'UTC' }).format(d);
}

export default function ImageStripMetadata({ t, ui, targets }: ToolIslandProps<Messages>) {
  const [o, setO] = useState<StripOptions>(DEFAULTS);
  const runKey = useMemo(() => JSON.stringify(o), [o]);
  const reports = useRef(new Map<string, { report: Report; options: StripOptions }>());

  const blockList = (blocks: Block[]) => formatList(blocks.map((b) => t.blocks[b]), ui.tag, 'unit');
  const coord = new Intl.NumberFormat(ui.tag, { maximumFractionDigits: 5, minimumFractionDigits: 5 });

  const found = (input: InputFile) => {
    const entry = reports.current.get(input.id);
    if (!entry) return null;
    const { report: r, options } = entry;
    const removed = removedBlocks(r, options);
    const rows: [string, string][] = [];
    if (r.gps) rows.push([t.fields.gps, `${coord.format(r.gps.lat)}, ${coord.format(r.gps.lon)}`]);
    if (r.camera) rows.push([t.fields.camera, r.camera]);
    if (r.lens) rows.push([t.fields.lens, r.lens]);
    if (r.serial) rows.push([t.fields.serial, r.serial]);
    if (r.taken) rows.push([t.fields.taken, formatExifDate(r.taken, ui.tag)]);
    if (r.author) rows.push([t.fields.author, r.author]);
    if (r.software) rows.push([t.fields.software, r.software]);
    if (r.textKeys.length) rows.push([t.fields.text, formatList(r.textKeys, ui.tag, 'unit')]);
    if (removed.length) rows.push([t.fields.removed, blockList(removed)]);
    const kept = [options.keepIcc && r.found.includes('icc') && t.keptIcc, options.keepOrientation && r.orientation && r.orientation !== 1 && t.keptOrientation].filter(
      (x): x is string => !!x,
    );
    if (kept.length) rows.push([t.fields.kept, formatList(kept, ui.tag, 'unit')]);
    return (
      <div className="found">
        <h3 className="found-h">
          <bdi>{formatMessage(ui.tag, t.foundIn, { name: input.file.name })}</bdi>
        </h3>
        {r.gps && (
          <p className="warn">
            <Icon name="alert" />
            <span>{t.gpsWarn}</span>
          </p>
        )}
        {rows.length ? (
          <table className="kv-table">
            <tbody>
              {rows.map(([k, v]) => (
                <tr key={k}>
                  <th scope="row">{k}</th>
                  <td>
                    <bdi>{v}</bdi>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p className="found-none">{t.nothing}</p>
        )}
      </div>
    );
  };

  return (
    <FileShell
      ui={ui}
      mode="each"
      auto
      accept={manifest.accepts}
      acceptLabels={['JPEG', 'PNG', 'WebP']}
      maxFileBytes={manifest.maxFileBytes}
      addLabel={t.add}
      dropLabel={t.drop}
      zipName="clean-images.zip"
      targets={targets}
      runKey={runKey}
      options={() => (
        <>
          <Check isSelected={o.keepOrientation} onChange={(v) => setO((p) => ({ ...p, keepOrientation: v }))}>
            {t.keepOrientation}
          </Check>
          <p className="field-hint">{t.keepOrientationHint}</p>
          <Check isSelected={o.keepIcc} onChange={(v) => setO((p) => ({ ...p, keepIcc: v }))}>
            {t.keepIcc}
          </Check>
          <p className="field-hint">{t.keepIccHint}</p>
        </>
      )}
      runEach={async (input, ctx) => {
        const r = await worker.call('strip', { blob: input.file, kind: input.kind, options: o }, { signal: ctx.signal });
        reports.current.set(input.id, { report: r.report, options: o });
        const removed = removedBlocks(r.report, o);
        const note = removed.length ? formatMessage(ui.tag, t.removedNote, { list: blockList(removed) }) : t.nothingShort;
        return [{ name: input.file.name, blob: r.blob, kind: input.kind, note }];
      }}
      errorMessage={(err) => {
        const code = err instanceof WorkerError && err.name === 'StripError' ? (err.code ?? null) : null;
        return code === 'corrupt' || code === 'unsupported' ? t.errors[code] : null;
      }}
      preview={(input) => found(input)}
    />
  );
}
