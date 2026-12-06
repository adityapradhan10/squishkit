import { useEffect, useMemo, useState } from 'react';
import { Button } from 'react-aria-components';
import { Check, Choices } from '../../components/controls';
import { Icon } from '../../components/Icon';
import { OutputText } from '../../components/OutputText';
import { SendTo } from '../../components/SendTo';
import { formatMessage } from '../../i18n/format';
import { saveBlob } from '../../lib/download';
import { formatBytes } from '../../lib/format';
import type { ToolIslandProps } from '../../lib/registry';
import { kindExt, sniffBytes } from '../../lib/sniff';
import { TextShell } from '../../shells/TextShell';
import type { Messages } from './i18n/en';
import { asText, bytesToBase64, decodeBase64, encodeText } from './logic';
import manifest from './manifest';
import './styles.css';

type Mode = 'encode' | 'decode';
interface Loaded {
  name: string;
  type: string;
  bytes: Uint8Array;
}

export default function Base64({ t, ui, targets }: ToolIslandProps<Messages>) {
  const [mode, setMode] = useState<Mode>('encode');
  const [urlSafe, setUrlSafe] = useState(false);
  const [wrap, setWrap] = useState(false);
  const [dataUrl, setDataUrl] = useState(false);
  const [file, setFile] = useState<Loaded | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);

  const onFile = (f: File) => {
    if (mode !== 'encode') return false;
    if (f.size > (manifest.maxFileBytes ?? Infinity)) {
      setFileError(formatMessage(ui.tag, ui.file.errSize, { name: f.name, size: formatBytes(manifest.maxFileBytes ?? 0, ui.tag) }));
      return true;
    }
    void f.arrayBuffer().then(
      (buf) => {
        const bytes = new Uint8Array(buf);
        setFile({ name: f.name, type: sniffBytes(bytes) ?? (f.type || 'application/octet-stream'), bytes });
        setFileError(null);
      },
      () => setFileError(formatMessage(ui.tag, ui.file.errRead, { name: f.name })),
    );
    return true;
  };

  const fileOut = useMemo(() => {
    if (!file) return '';
    const b64 = bytesToBase64(file.bytes, { urlSafe: urlSafe && !dataUrl, wrap: wrap && !dataUrl });
    return dataUrl ? `data:${file.type};base64,${b64}` : b64;
  }, [file, urlSafe, wrap, dataUrl]);

  return (
    <TextShell
      ui={ui}
      inputs={[{ label: mode === 'encode' ? t.inputEncode : t.inputDecode, placeholder: mode === 'encode' ? t.placeholderEncode : t.placeholderDecode, rows: 8 }]}
      onFile={onFile}
      options={
        <>
          <Choices
            label={t.mode}
            value={mode}
            onChange={(m) => {
              setMode(m);
              setFile(null);
            }}
            options={[
              { value: 'encode', label: t.encode },
              { value: 'decode', label: t.decode },
            ]}
          />
          {mode === 'encode' && (
            <fieldset className="checks">
              <legend className="sr-only">{t.options}</legend>
              <Check isSelected={urlSafe} onChange={setUrlSafe} isDisabled={dataUrl && !!file}>
                {t.urlSafe}
              </Check>
              <Check isSelected={wrap} onChange={setWrap} isDisabled={dataUrl && !!file}>
                {t.wrap}
              </Check>
              {file && (
                <Check isSelected={dataUrl} onChange={setDataUrl}>
                  {t.dataUrl}
                </Check>
              )}
            </fieldset>
          )}
          {mode === 'encode' && !file && <p className="field-hint">{t.fileHint}</p>}
        </>
      }
    >
      {([input = '']) => {
        if (fileError) return <div className="panel"><p className="err-msg pad" role="alert">{fileError}</p></div>;
        if (mode === 'encode' && file)
          return (
            <OutputText
              ui={ui}
              value={fileOut}
              label={ui.text.output}
              fileName={`${file.name}.b64.txt`}
              head={
                <span className="file-chip" data-testid="file">
                  <b>{file.name}</b> · {formatBytes(file.bytes.length, ui.tag)}
                  <Button className="btn btn-sm btn-ghost" onPress={() => setFile(null)}>
                    <Icon name="x" />
                    <span>{t.removeFile}</span>
                  </Button>
                </span>
              }
            />
          );
        if (!input.trim()) return <div className="panel empty">{t.empty}</div>;
        if (mode === 'encode') {
          const out = encodeText(input, { urlSafe, wrap });
          return <OutputText ui={ui} value={out} label={ui.text.output} fileName="base64.txt" />;
        }
        return <Decoded input={input} t={t} ui={ui} targets={targets} />;
      }}
    </TextShell>
  );
}

function Decoded({ input, t, ui, targets }: { input: string; t: Messages; ui: ToolIslandProps<Messages>['ui']; targets: ToolIslandProps<Messages>['targets'] }) {
  const r = useMemo(() => decodeBase64(input), [input]);
  const text = r.ok ? asText(r.bytes) : null;
  const kind = r.ok && text === null ? sniffBytes(r.bytes) : null;
  const blob = useMemo(() => (r.ok && text === null ? new Blob([r.bytes as Uint8Array<ArrayBuffer>], { type: kind ?? r.mime ?? 'application/octet-stream' }) : null), [r, text, kind]);
  const [preview, setPreview] = useState<string | null>(null);
  useEffect(() => {
    if (!blob || !kind?.startsWith('image/') || kind === 'image/svg+xml' || kind === 'image/heic') return;
    const url = URL.createObjectURL(blob);
    queueMicrotask(() => setPreview(url));
    return () => {
      URL.revokeObjectURL(url);
      setPreview(null);
    };
  }, [blob, kind]);

  if (!r.ok)
    return (
      <div className="panel">
        <p className="err-msg pad" role="alert">
          {formatMessage(ui.tag, t.invalid, { position: r.at + 1 })}
        </p>
      </div>
    );
  if (text !== null) return <OutputText ui={ui} value={text} label={ui.text.output} fileName="decoded.txt" />;
  const name = `decoded.${kind ? kindExt[kind] : 'bin'}`;
  return (
    <>
      <div className="panel">
        <div className="panel-head">
          <span data-testid="binary">{formatMessage(ui.tag, t.binary, { type: kind ?? r.mime ?? t.unknownType, size: formatBytes(r.bytes.length, ui.tag) })}</span>
          <Button className="btn btn-sm" onPress={() => blob && saveBlob(blob, name)}>
            <Icon name="download" />
            <span>{ui.common.download}</span>
          </Button>
        </div>
        {preview && <img className="decoded-img" src={preview} alt={t.previewAlt} />}
      </div>
      {kind && blob && (
        <div className="step notes">
          <SendTo label={ui.sendTo} targets={targets} kind={kind} items={() => [{ kind: 'file', name, blob }]} />
        </div>
      )}
    </>
  );
}
