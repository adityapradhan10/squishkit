import { useCallback, useState } from 'react';
import { Check, NumberInput, TextInput } from '../../components/controls';
import { formatMessage } from '../../i18n/format';
import { formatNumber } from '../../lib/format';
import { strengthOf } from '../../lib/random';
import type { ToolIslandProps } from '../../lib/registry';
import { GeneratorShell } from '../../shells/GeneratorShell';
import type { Messages } from './i18n/en';
import { generatePassword, passwordBits, pools, setIds, type SetId } from './logic';

export default function Password({ t, ui }: ToolIslandProps<Messages>) {
  const [length, setLength] = useState(20);
  const [use, setUse] = useState<readonly SetId[]>(setIds);
  const [avoidLookAlikes, setAvoid] = useState(false);
  const [exclude, setExclude] = useState('');
  const [requireEach, setRequireEach] = useState(true);
  const opts = { length: Math.min(128, Math.max(4, Math.round(length))), use, avoidLookAlikes, exclude, requireEach };
  const empty = pools(opts).length === 0;
  const generate = useCallback(
    (n: number) => (empty ? [] : Array.from({ length: n }, () => generatePassword(opts))),
    // Keyed on the option values, not `opts`, which is a new object every render.
    [empty, opts.length, use, avoidLookAlikes, exclude, requireEach],
  );
  const bits = passwordBits(opts);

  return (
    <GeneratorShell
      ui={ui}
      generate={generate}
      maxCount={100}
      fileName="passwords.txt"
      resultsLabel={t.results}
      summary={
        empty ? (
          <span className="err-msg" role="alert">
            {t.noChars}
          </span>
        ) : (
          <span className={`strength is-${strengthOf(bits)}`} data-testid="strength">
            {formatMessage(ui.tag, t.strength, { strength: t.strengths[strengthOf(bits)], bits: formatNumber(Math.floor(bits), ui.tag) })}
          </span>
        )
      }
      options={
        <>
          <NumberInput label={t.length} hint={t.lengthHint} value={length} onChange={setLength} minValue={4} maxValue={128} locale={ui.tag} formatOptions={{ maximumFractionDigits: 0 }} />
          <fieldset className="checks">
            <legend className="field-label">{t.characters}</legend>
            {setIds.map((id) => (
              <Check key={id} isSelected={use.includes(id)} onChange={(on) => setUse(setIds.filter((x) => (x === id ? on : use.includes(x))))}>
                {t.sets[id]}
              </Check>
            ))}
          </fieldset>
          <fieldset className="checks">
            <legend className="sr-only">{t.rules}</legend>
            <Check isSelected={requireEach} onChange={setRequireEach}>
              {t.requireEach}
            </Check>
            <Check isSelected={avoidLookAlikes} onChange={setAvoid}>
              {t.avoidLookAlikes}
            </Check>
          </fieldset>
          <TextInput label={t.exclude} hint={t.excludeHint} value={exclude} onChange={setExclude} dir="ltr" />
        </>
      }
    />
  );
}
