import { useRef, useState } from 'react';
import { Button } from 'react-aria-components';
import { BlobImage } from '../../components/BlobImage';
import { Icon } from '../../components/Icon';
import { formatMessage } from '../../i18n/format';
import { copyText } from '../../lib/download';
import { formatBytes, formatNumber } from '../../lib/format';
import type { ToolIslandProps } from '../../lib/registry';
import { createClient } from '../../lib/worker-rpc';
import { FileShell } from '../../shells/FileShell';
import type { ShellStrings } from '../../lib/shell-strings';
import type { Messages } from './i18n/en';
import { dms, fieldCount, findings, isKnown, outputName, shutterFraction, summarize, type Group, type Val } from './logic';
import manifest from './manifest';
import type { api } from './worker';
import './styles.css';

const worker = createClient<typeof api>(() => new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' }));

interface Result {
  readonly groups: Group[];
  readonly thumbnail: Blob | null;
}

export default function ImageMetadataView({ t, ui, lang, targets }: ToolIslandProps<Messages>) {
  const results = useRef(new Map<string, Result>());
  return (
    <FileShell
      ui={ui}
      mode="each"
      auto
      accept={manifest.accepts}
      acceptLabels={['JPEG', 'PNG', 'WebP', 'AVIF', 'HEIC']}
      maxFileBytes={manifest.maxFileBytes}
      addLabel={t.add}
      dropLabel={t.drop}
      zipName="metadata.zip"
      targets={targets}
      runEach={async (input, ctx) => {
        const r = await worker.call('read', { blob: input.file }, { signal: ctx.signal });
        results.current.set(input.id, r);
        const count = fieldCount(r.groups);
        return [
          {
            name: outputName(input.file.name),
            blob: new Blob([r.json], { type: 'application/json' }),
            kind: 'json',
            note: count ? formatMessage(ui.tag, t.fields, { count }) : t.none,
          },
        ];
      }}
      preview={(input) => {
        const r = results.current.get(input.id);
        return r ? <Report r={r} t={t} ui={ui} stripHref={`/${lang}/image-strip-metadata/`} /> : null;
      }}
    />
  );
}

function Report({ r, t, ui, stripHref }: { r: Result; t: Messages; ui: ShellStrings; stripHref: string }) {
  const s = summarize(r.groups);
  const found = findings(s, !!r.thumbnail);
  const n = (v: number, digits = 2) => formatNumber(v, ui.tag, { maximumFractionDigits: digits });
  const date = (d: Date) => new Intl.DateTimeFormat(ui.tag, { dateStyle: 'medium', timeStyle: 'medium' }).format(d);
  const show = (v: Val): string =>
    v.t === 'text' ? v.v : v.t === 'num' ? n(v.v, 6) : v.t === 'nums' ? v.v.map((x) => n(x, 6)).join(', ') : v.t === 'date' ? date(v.v) : formatMessage(ui.tag, t.binary, { size: formatBytes(v.v, ui.tag) });

  const settings = [
    s.exposure !== undefined && (shutterFraction(s.exposure) ? formatMessage(ui.tag, t.shutter, { n: n(shutterFraction(s.exposure)!) }) : formatMessage(ui.tag, t.seconds, { n: n(s.exposure, 1) })),
    s.fNumber !== undefined && formatMessage(ui.tag, t.aperture, { n: n(s.fNumber, 1) }),
    s.iso !== undefined && formatMessage(ui.tag, t.iso, { n: n(s.iso, 0) }),
    s.focal !== undefined && formatMessage(ui.tag, t.focal, { n: n(s.focal, 1) }),
  ].filter(Boolean);
  const rows: [string, string][] = [];
  if (s.camera) rows.push([t.summary.camera, s.camera]);
  if (s.lens) rows.push([t.summary.lens, s.lens]);
  if (settings.length) rows.push([t.summary.settings, settings.join(' · ')]);
  if (s.taken) rows.push([t.summary.taken, show(s.taken)]);
  if (s.width && s.height) rows.push([t.summary.size, formatMessage(ui.tag, t.pixels, { w: n(s.width, 0), h: n(s.height, 0) })]);
  if (s.author) rows.push([t.summary.author, s.author]);
  if (s.serial) rows.push([t.summary.serial, s.serial]);
  if (s.software) rows.push([t.summary.software, s.software]);

  return (
    <div className="meta-report">
      {found.length > 0 ? (
        <section className="callout meta-found" aria-labelledby="h-found">
          <h3 id="h-found">
            <Icon name="shield" /> {t.foundTitle}
          </h3>
          <ul className="warn-list">
            {found.map((f) => (
              <li key={f}>{t.findings[f]}</li>
            ))}
          </ul>
          <p>
            {t.foundHint} <a href={stripHref}>{t.stripLink}</a>
          </p>
        </section>
      ) : (
        <p className="status-ok pad">{r.groups.length ? t.nothingPersonal : t.none}</p>
      )}
      {s.location && <Location loc={s.location} t={t} ui={ui} />}
      {rows.length > 0 && (
        <table className="kv-table">
          <caption className="sr-only">{t.summaryTitle}</caption>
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
      )}
      {r.thumbnail && (
        <figure className="meta-thumb">
          <BlobImage blob={r.thumbnail} alt={t.thumbnailAlt} />
          <figcaption className="field-hint">{t.thumbnailNote}</figcaption>
        </figure>
      )}
      {r.groups.map((g) => (
        <details key={g.id} className="meta-group">
          <summary>
            {isKnown(g.id) ? t.groups[g.id] : formatMessage(ui.tag, t.xmpGroup, { ns: g.id })} <span className="field-hint">{formatMessage(ui.tag, t.fields, { count: g.entries.length })}</span>
          </summary>
          <table className="kv-table">
            <tbody>
              {g.entries.map((e) => (
                <tr key={e.key}>
                  <th scope="row" dir="ltr">
                    {e.key}
                  </th>
                  <td>
                    <bdi>{show(e.value)}</bdi>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </details>
      ))}
    </div>
  );
}

function Location({ loc, t, ui }: { loc: { lat: number; lon: number; alt?: number }; t: Messages; ui: ShellStrings }) {
  const [copied, setCopied] = useState(false);
  const plain = `${loc.lat.toFixed(6)}, ${loc.lon.toFixed(6)}`;
  const part = (v: number, pos: string, neg: string) => {
    const x = dms(v);
    return formatMessage(ui.tag, t.dms, { d: formatNumber(x.d, ui.tag), m: formatNumber(x.m, ui.tag), s: formatNumber(x.s, ui.tag, { maximumFractionDigits: 2 }), dir: v >= 0 ? pos : neg });
  };
  return (
    <section className="meta-loc" aria-labelledby="h-loc">
      <h3 id="h-loc">{t.location}</h3>
      <p className="mono" dir="ltr">
        {plain}
      </p>
      <p>
        <bdi>
          {part(loc.lat, t.north, t.south)}, {part(loc.lon, t.east, t.west)}
        </bdi>
        {loc.alt !== undefined && <> · {formatMessage(ui.tag, t.altitude, { n: formatNumber(loc.alt, ui.tag, { maximumFractionDigits: 1 }) })}</>}
      </p>
      <Button className="btn btn-sm" onPress={async () => setCopied(await copyText(plain))}>
        <Icon name={copied ? 'check' : 'copy'} />
        <span aria-live="polite">{copied ? ui.common.copied : t.copyCoords}</span>
      </Button>
      <p className="field-hint">{t.noMap}</p>
    </section>
  );
}
