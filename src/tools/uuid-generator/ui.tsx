import { useCallback, useState } from 'react';
import { Check, Choices } from '../../components/controls';
import type { ToolIslandProps } from '../../lib/registry';
import { GeneratorShell } from '../../shells/GeneratorShell';
import type { Messages } from './i18n/en';
import { generateIds, type IdKind } from './logic';

export default function UuidGenerator({ t, ui }: ToolIslandProps<Messages>) {
  const [kind, setKind] = useState<IdKind>('uuid4');
  const [upper, setUpper] = useState(false);
  const [hyphens, setHyphens] = useState(true);
  const generate = useCallback((n: number) => generateIds(n, { kind, upper, hyphens }), [kind, upper, hyphens]);
  const isUlid = kind === 'ulid';
  return (
    <GeneratorShell
      ui={ui}
      generate={generate}
      maxCount={1000}
      fileName={`${kind}.txt`}
      options={
        <>
          <Choices
            label={t.kind}
            value={kind}
            onChange={setKind}
            options={[
              { value: 'uuid4', label: t.uuid4 },
              { value: 'uuid7', label: t.uuid7 },
              { value: 'ulid', label: 'ULID' },
            ]}
          />
          <p className="field-hint">{t[`${kind}Hint`]}</p>
          <Check isSelected={upper && !isUlid} onChange={setUpper} isDisabled={isUlid}>
            {t.upper}
          </Check>
          <Check isSelected={hyphens && !isUlid} onChange={setHyphens} isDisabled={isUlid}>
            {t.hyphens}
          </Check>
        </>
      }
    />
  );
}
