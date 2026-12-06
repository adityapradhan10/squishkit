import { formatNumber } from '../../lib/format';
import type { ToolIslandProps } from '../../lib/registry';
import { TextShell } from '../../shells/TextShell';
import type { Messages } from './i18n/en';
import { countText } from './logic';
import './styles.css';

export default function WordCount({ t, ui }: ToolIslandProps<Messages>) {
  const n = (v: number) => formatNumber(v, ui.tag);
  const minutes = (m: number) =>
    m < 1
      ? formatNumber(Math.max(1, Math.round(m * 60)), ui.tag, { style: 'unit', unit: 'second', unitDisplay: 'long' })
      : formatNumber(Math.round(m), ui.tag, { style: 'unit', unit: 'minute', unitDisplay: 'long' });
  return (
    <TextShell ui={ui} inputs={[{ label: t.input, placeholder: t.placeholder, accept: 'text/plain,.txt,.md,.csv', rows: 12 }]} outputLabel={t.counts}>
      {([input = '']) => {
        const c = countText(input, ui.tag);
        const stats: [string, string][] = [
          [t.words, n(c.words)],
          [t.characters, n(c.characters)],
          [t.charactersNoSpaces, n(c.charactersNoSpaces)],
          [t.sentences, n(c.sentences)],
          [t.paragraphs, n(c.paragraphs)],
          [t.lines, n(c.lines)],
          [t.reading, c.words ? minutes(c.readingMinutes) : '—'],
          [t.speaking, c.words ? minutes(c.speakingMinutes) : '—'],
        ];
        return (
          <div className="panel">
            <dl className="stats" aria-live="polite" data-testid="stats">
              {stats.map(([label, value]) => (
                <div className="stat" key={label}>
                  <dt>
                    <span>{label}</span>
                  </dt>
                  <dd>
                    <b>{value}</b>
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        );
      }}
    </TextShell>
  );
}
