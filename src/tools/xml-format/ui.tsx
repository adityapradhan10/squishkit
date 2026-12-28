import { OutputText } from '../../components/OutputText';
import type { ToolIslandProps } from '../../lib/registry';
import { TextShell } from '../../shells/TextShell';
import type { Messages } from './i18n/en';
import { decodeXml, formatXml, hasDoctype, maxLength } from './logic';

const example = '<?xml version="1.0"?>\n<books><book id="1"><title>星の旅</title><price>12</price></book></books>';

function processXml(input: string, t: Messages) {
  const error = validate(input);
  if (error) return { error: error === 'invalid' ? t.invalid : error === 'doctype' ? t.doctype : t.limit };
  const value = formatXml(input);
  return value === undefined ? { error: t.limit } : { value };
}

function validate(input: string): 'limit' | 'doctype' | 'invalid' | undefined {
  if (input.length > maxLength) return 'limit';
  if (hasDoctype(input)) return 'doctype';
  return isMalformed(input) ? 'invalid' : undefined;
}

function isMalformed(input: string): boolean {
  if (!hasParseError(input)) return false;
  // Browsers insert a parsererror element for malformed input, but users
  // can also write that element. Disambiguate only element names, never
  // namespace declarations or attribute values. Only shift complete local names
  // in the parsererror, parsererror_, ... sequence to avoid collisions.
  const probe = input.replace(/(<\/?(?:[^\s<>/:]+:)?parsererror_*)(?=[\s/>])/g, '$1_');
  return probe === input || hasParseError(probe);
}

function hasParseError(input: string): boolean {
  const doc = new DOMParser().parseFromString(input, 'application/xml');
  return (
    doc.getElementsByTagNameNS('http://www.mozilla.org/newlayout/xml/parsererror.xml', 'parsererror').length > 0 ||
    doc.getElementsByTagNameNS('http://www.w3.org/1999/xhtml', 'parsererror').length > 0
  );
}

export default function XmlFormat({ t, ui }: ToolIslandProps<Messages>) {
  return (
    <TextShell
      ui={ui}
      inputs={[
        {
          label: t.input,
          placeholder: t.placeholder,
          example,
          accept: 'application/xml,text/xml,.xml,.txt',
          rows: 12,
          maxBytes: maxLength,
          readText: async (file) => decodeXml(new Uint8Array(await file.arrayBuffer())),
        },
      ]}
    >
      {([input = '']) => {
        if (!input.trim()) return <div className="panel empty">{t.empty}</div>;
        const result = processXml(input, t);
        if (result.value === undefined)
          return (
            <div className="panel">
              <p role="alert" className="status status-err warn">
                {result.error}
              </p>
            </div>
          );
        return (
          <OutputText
            ui={ui}
            label={ui.text.output}
            value={result.value}
            head={<span className="status-ok">{t.valid}</span>}
            fileName="formatted.xml"
            type="application/xml"
            send
          />
        );
      }}
    </TextShell>
  );
}
