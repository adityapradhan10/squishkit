/**
 * CSV reading shared by the CSV tools: papaparse (MIT) plus our warnings and column naming.
 * Import it only from workers so papaparse stays off the page (check-chunks enforces this).
 */
import Papa from 'papaparse';
import type { CsvWarning, Delimiter } from './csv-options';
import { maxOf } from './array';

export * from './csv-options';


export interface ParsedCsv {
  readonly rows: string[][];
  readonly delimiter: string;
  /** At most MAX_WARNINGS, rows numbered from 1 as a spreadsheet shows them. */
  readonly warnings: CsvWarning[];
  /** Cells in the first row (with a header) or the widest row (without). */
  readonly width: number;
}

export const MAX_WARNINGS = 20;

/** Parses CSV text; blank lines are skipped. `header` decides which row sets the expected width. */
export function parseCsv(text: string, delimiter: Delimiter, header: boolean): ParsedCsv {
  const parsed = Papa.parse<string[]>(text, { delimiter: delimiter === 'auto' ? '' : delimiter, skipEmptyLines: 'greedy' });
  const rows = parsed.data;
  const warnings: CsvWarning[] = [];
  for (const e of parsed.errors) {
    if (warnings.length >= MAX_WARNINGS) break;
    if (e.code === 'UndetectableDelimiter') {
      if (!rows.some((r) => r.length > 1)) warnings.push({ code: 'delimiter' });
    } else if (e.code === 'MissingQuotes' || e.code === 'InvalidQuotes') warnings.push({ code: 'quotes', row: (e.row ?? 0) + 1 });
  }
  const width = !rows.length ? 0 : header ? rows[0]!.length : maxOf(rows, (r) => r.length);
  for (const [i, r] of rows.entries()) {
    if (warnings.length >= MAX_WARNINGS) break;
    if (i > 0 && r.length !== width) warnings.push({ code: 'fieldCount', row: i + 1, expected: width, found: r.length });
  }
  return { rows, delimiter: parsed.meta.delimiter, warnings, width };
}

/** Unique, non-empty column names: "", "a", "a" → "column_1", "a", "a_2". */
export function columnNames(row: readonly string[]): string[] {
  const bases = row.map((raw, i) => raw.trim() || `column_${i + 1}`);
  // Reserve every name as written first, so a later "a_2" header isn't taken by a renamed "a".
  const taken = new Set(bases);
  const firstSeen = new Set<string>();
  return bases.map((base) => {
    if (!firstSeen.has(base)) {
      firstSeen.add(base);
      return base;
    }
    let n = 2;
    while (taken.has(`${base}_${n}`)) n++;
    const name = `${base}_${n}`;
    taken.add(name);
    return name;
  });
}
