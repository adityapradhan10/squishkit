/** CSV option lists and result types, safe to import on a page (no parser). */
export const delimiters = ['auto', ',', ';', '\t', '|'] as const;
export type Delimiter = (typeof delimiters)[number];
export const delimiterKey = { ',': 'comma', ';': 'semicolon', '\t': 'tab', '|': 'pipe' } as const;

export type CsvWarning =
  | { readonly code: 'fieldCount'; readonly row: number; readonly expected: number; readonly found: number }
  | { readonly code: 'quotes'; readonly row: number }
  | { readonly code: 'delimiter' };
