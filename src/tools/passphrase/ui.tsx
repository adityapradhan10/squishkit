import { useCallback, useState } from 'react';
import { Check, Choices, NumberInput } from '../../components/controls';
import { formatMessage } from '../../i18n/format';
import { formatNumber } from '../../lib/format';
import { strengthOf } from '../../lib/random';
import type { ToolIslandProps } from '../../lib/registry';
import { GeneratorShell } from '../../shells/GeneratorShell';
import type { Messages } from './i18n/en';
import { generatePassphrase, passphraseBits, separators, type Separator } from './logic';

const sepIds = Object.keys(separators) as Separator[];

export default function Passphrase({ t, ui }: ToolIslandProps<Messages>) {
  const [words, setWords] = useState(6);
  const [separator, setSeparator] = useState<Separator>('hyphen');
  const [capitalize, setCapitalize] = useState(false);
  const [addDigit, setAddDigit] = useState(false);
  const n = Math.min(20, Math.max(3, Math.round(words)));
  const generate = useCallback(
    (count: number) => Array.from({ length: count }, () => generatePassphrase({ words: n, separator, capitalize, addDigit })),
    [n, separator, capitalize, addDigit],
  );
  const bits = passphraseBits({ words: n, separator, capitalize, addDigit });

  return (
    <GeneratorShell
      ui={ui}
      generate={generate}
      maxCount={100}
      fileName="passphrases.txt"
      resultsLabel={t.results}
      summary={
        <span className={`strength is-${strengthOf(bits)}`} data-testid="strength">
          {formatMessage(ui.tag, t.strength, { strength: t.strengths[strengthOf(bits)], bits: formatNumber(Math.floor(bits), ui.tag) })}
        </span>
      }
      options={
        <>
          <NumberInput label={t.words} hint={t.wordsHint} value={words} onChange={setWords} minValue={3} maxValue={20} locale={ui.tag} formatOptions={{ maximumFractionDigits: 0 }} />
          <Choices label={t.separator} value={separator} onChange={setSeparator} options={sepIds.map((id) => ({ value: id, label: t.separators[id] }))} />
          <fieldset className="checks">
            <legend className="sr-only">{t.extras}</legend>
            <Check isSelected={capitalize} onChange={setCapitalize}>
              {t.capitalize}
            </Check>
            <Check isSelected={addDigit} onChange={setAddDigit}>
              {t.addDigit}
            </Check>
          </fieldset>
        </>
      }
    />
  );
}
