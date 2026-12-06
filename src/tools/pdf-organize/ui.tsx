import { useRef, useState } from 'react';
import { Button } from 'react-aria-components';
import { Icon } from '../../components/Icon';
import { PageCanvas, usePdfDoc } from '../../components/PdfThumbs';
import { formatMessage } from '../../i18n/format';
import type { ToolIslandProps } from '../../lib/registry';
import { pdfWorker as worker } from '../../lib/pdf/client';
import { WorkerError } from '../../lib/worker-rpc';
import { FileShell, type InputFile } from '../../shells/FileShell';
import type { ShellStrings } from '../../lib/shell-strings';
import type { Messages } from './i18n/en';
import { changed, hasPages, initial, insertBlank, move, organizedName, remove, reverse, rotate, rotateAll, toPlan, type Entry } from './logic';
import manifest from './manifest';
import './styles.css';


class NoPagesError extends Error {}

interface Doc {
  readonly id: string;
  readonly pages: number;
}

function Organizer(props: { input: InputFile; list: Entry[]; setList: (l: Entry[]) => void; onLoad: (pages: number) => void; t: Messages; ui: ShellStrings; pages: number }) {
  const { t, ui, list, setList } = props;
  const { doc, error } = usePdfDoc(props.input.file, props.onLoad);
  const blanks = useRef(0);
  const newKey = () => `b${++blanks.current}`;
  const [live, setLive] = useState('');

  if (error) return <p className="err-msg">{t.errors[error]}</p>;
  if (!doc) return <p className="field-hint">{t.loading}</p>;

  const name = (e: Entry) => (e.kind === 'page' ? formatMessage(ui.tag, t.page, { n: e.source + 1 }) : t.blank);
  const act = (next: Entry[], message: string) => {
    setList(next);
    setLive(message);
  };

  return (
    <div className="org">
      <div className="thumb-actions">
        <span className="field-hint">{formatMessage(ui.tag, t.count, { count: list.length })}</span>
        <Button className="btn btn-sm" onPress={() => act(rotateAll(list, -90), t.rotatedAll)}>
          <Icon name="rotate-ccw" />
          <span>{t.rotateAllLeft}</span>
        </Button>
        <Button className="btn btn-sm" onPress={() => act(rotateAll(list, 90), t.rotatedAll)}>
          <Icon name="rotate-cw" />
          <span>{t.rotateAllRight}</span>
        </Button>
        <Button className="btn btn-sm" onPress={() => act(reverse(list), t.reversed)}>
          <Icon name="swap" />
          <span>{t.reverse}</span>
        </Button>
        <Button className="btn btn-sm" onPress={() => act(insertBlank(list, -1, newKey()), t.blankAdded)}>
          <Icon name="plus" />
          <span>{t.blankFirst}</span>
        </Button>
        <Button className="btn btn-sm btn-ghost" isDisabled={!changed(list, props.pages)} onPress={() => act(initial(props.pages), t.wasReset)}>
          <Icon name="refresh" />
          <span>{t.reset}</span>
        </Button>
      </div>
      <p className="sr-only" aria-live="polite">
        {live}
      </p>
      <ol className="org-grid">
        {list.map((e, i) => {
          const label = name(e);
          const at = (s: string) => formatMessage(ui.tag, s, { page: label });
          return (
            <li key={e.key} className={`org-card${e.kind === 'blank' ? ' is-blank' : ''}`} data-testid="org-card">
              <div className="org-frame">{e.kind === 'page' ? <PageCanvas doc={doc} index={e.source} style={{ rotate: `${e.rotate}deg` }} /> : <span className="org-blank" />}</div>
              <span className="thumb-n">
                <span className="org-pos">{formatMessage(ui.tag, t.position, { n: i + 1 })}</span> {label}
                {e.kind === 'page' && e.rotate !== 0 && <span className="org-turn"> · {formatMessage(ui.tag, t.turned, { deg: e.rotate })}</span>}
              </span>
              <div className="org-tools">
                <Button className="btn btn-sm btn-ghost btn-icon" aria-label={at(t.rotateLeft)} isDisabled={e.kind === 'blank'} onPress={() => act(rotate(list, i, -90), at(t.rotateLeft))}>
                  <Icon name="rotate-ccw" />
                </Button>
                <Button className="btn btn-sm btn-ghost btn-icon" aria-label={at(t.rotateRight)} isDisabled={e.kind === 'blank'} onPress={() => act(rotate(list, i, 90), at(t.rotateRight))}>
                  <Icon name="rotate-cw" />
                </Button>
                <Button className="btn btn-sm btn-ghost btn-icon" aria-label={at(t.delete)} onPress={() => act(remove(list, i), at(t.deleted))}>
                  <Icon name="trash" />
                </Button>
                <Button className="btn btn-sm btn-ghost btn-icon" aria-label={at(t.earlier)} isDisabled={i === 0} onPress={() => act(move(list, i, -1), at(t.moved))}>
                  <Icon name="arrow" className="point-start" />
                </Button>
                <Button className="btn btn-sm btn-ghost btn-icon" aria-label={at(t.blankAfter)} onPress={() => act(insertBlank(list, i, newKey()), t.blankAdded)}>
                  <Icon name="plus" />
                </Button>
                <Button className="btn btn-sm btn-ghost btn-icon" aria-label={at(t.later)} isDisabled={i === list.length - 1} onPress={() => act(move(list, i, 1), at(t.moved))}>
                  <Icon name="arrow" className="flip-rtl" />
                </Button>
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

export default function PdfOrganize({ t, ui, targets }: ToolIslandProps<Messages>) {
  const [doc, setDoc] = useState<Doc | null>(null);
  const [list, setList] = useState<Entry[]>([]);

  return (
    <FileShell
      ui={ui}
      mode="all"
      multiple={false}
      accept={manifest.accepts}
      acceptLabels={['PDF']}
      maxFileBytes={manifest.maxFileBytes}
      addLabel={t.add}
      dropLabel={t.drop}
      runLabel={t.run}
      zipName="organized-pdf.zip"
      targets={targets}
      runKey={JSON.stringify(list)}
      stage={(files) => {
        const input = files[0];
        if (!input) return null;
        const current = doc?.id === input.id ? list : [];
        return (
          <Organizer
            key={input.id}
            input={input}
            list={current}
            setList={setList}
            pages={doc?.id === input.id ? doc.pages : 0}
            onLoad={(pages) => {
              setDoc({ id: input.id, pages });
              setList(initial(pages));
            }}
            t={t}
            ui={ui}
          />
        );
      }}
      runAll={async (inputs, ctx) => {
        const input = inputs[0]!;
        if (doc?.id !== input.id || !hasPages(list)) throw new NoPagesError();
        const blob = await worker.call('organize', { file: input.file, plan: toPlan(list) }, { signal: ctx.signal, onProgress: ctx.progress });
        return [{ name: organizedName(input.file.name), blob, kind: 'application/pdf' }];
      }}
      errorMessage={(err) => {
        if (err instanceof NoPagesError) return t.errors.noPages;
        const code = err instanceof WorkerError && err.name === 'PdfError' ? (err.code ?? null) : null;
        return code === 'encrypted' || code === 'corrupt' ? t.errors[code] : code === 'empty' ? t.errors.noPages : null;
      }}
    />
  );
}
