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
  /** At most MAX_WARNINGS, rows numbered from 1 as a spreadsheet shows them (lines with `preserveBlankRecords`). */
  readonly warnings: CsvWarning[];
  /** Cells in the first row (with a header) or the widest row (without). */
  readonly width: number;
}

export const MAX_WARNINGS = 20;

type HeaderMode = boolean | 'preserveBlankRecords';

/**
 * A physical line holding nothing but spaces or tabs (other than the delimiter), as
 * `skipEmptyLines: 'greedy'` would drop. Records such as `""`, `,,` or a TSV line of tabs are kept.
 */
function isBlankLine(input: string, start: number, { cursor, linebreak, delimiter }: Papa.ParseMeta): boolean {
  const end = input.startsWith(linebreak, cursor - linebreak.length) ? cursor - linebreak.length : cursor;
  const line = input.slice(start, Math.max(start, end));
  return /^[ \t]*$/u.test(line) && !line.includes(delimiter);
}

function countLines(text: string, linebreak: string): number {
  const mark = linebreak === '\r' ? '\r' : '\n';
  let count = 0;
  for (let at = text.indexOf(mark); at !== -1; at = text.indexOf(mark, at + 1)) count++;
  return count;
}

interface Records {
  readonly parsed: Papa.ParseResult<string[]>;
  /** The physical line (from 1) each record starts on, when blank lines were skipped. */
  readonly lines?: readonly number[];
}

/** Retains explicit records (including `""`) and uses Papa's cursor to skip only blank lines. */
function parseExplicitRecords(text: string, delimiter: string): Records {
  const preview = Papa.parse<string[]>(text, { delimiter, preview: 10, skipEmptyLines: true });
  const input = text.replace(/^\uFEFF/u, ''); // Papa removes the BOM before counting offsets.
  const data: string[][] = [];
  const lines: number[] = [];
  const errors = preview.errors.filter((error) => error.code === 'UndetectableDelimiter');
  let start = 0;
  let line = 1;
  Papa.parse<string[]>(text, {
    delimiter: preview.meta.delimiter,
    step({ data: row, errors: currentErrors, meta }) {
      for (const error of currentErrors.slice(0, MAX_WARNINGS - errors.length)) errors.push({ ...error, row: data.length });
      if (!isBlankLine(input, start, meta)) {
        data.push(row);
        lines.push(line);
      }
      line += countLines(input.slice(start, meta.cursor), meta.linebreak);
      start = meta.cursor;
    },
  });
  return { parsed: { data, errors, meta: preview.meta }, lines };
}

function readRecords(text: string, delimiter: string, header: HeaderMode): Records {
  return header === 'preserveBlankRecords'
    ? parseExplicitRecords(text, delimiter)
    : { parsed: Papa.parse<string[]>(text, { delimiter, skipEmptyLines: 'greedy' }) };
}

/**
 * Parses CSV text. Header mode uses the first row for width. `preserveBlankRecords` also retains
 * records such as `,,` and numbers warnings by the physical line the record starts on.
 */
export function parseCsv(text: string, delimiter: Delimiter, header: HeaderMode): ParsedCsv {
  const { parsed, lines } = readRecords(text, delimiter === 'auto' ? '' : delimiter, header);
  const rowNumber = (index: number) => lines?.[index] ?? index + 1;
  const rows = parsed.data;
  const warnings: CsvWarning[] = [];
  for (const e of parsed.errors) {
    if (warnings.length >= MAX_WARNINGS) break;
    if (e.code === 'UndetectableDelimiter') {
      if (!rows.some((r) => r.length > 1)) warnings.push({ code: 'delimiter' });
    } else if (e.code === 'MissingQuotes' || e.code === 'InvalidQuotes') warnings.push({ code: 'quotes', row: rowNumber(e.row ?? 0) });
  }
  const width = !rows.length ? 0 : header ? rows[0]!.length : maxOf(rows, (r) => r.length);
  for (const [i, r] of rows.entries()) {
    if (warnings.length >= MAX_WARNINGS) break;
    if (i > 0 && r.length !== width) warnings.push({ code: 'fieldCount', row: rowNumber(i), expected: width, found: r.length });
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
