import { format } from 'sql-formatter';
import { readError, type SqlOptions, type SqlResult } from './logic';

export function formatSql(input: string, o: SqlOptions): SqlResult {
  try {
    const output = format(input, {
      language: o.dialect,
      keywordCase: o.keywordCase,
      dataTypeCase: o.keywordCase,
      functionCase: o.keywordCase,
      tabWidth: o.indent === '4' ? 4 : 2,
      useTabs: o.indent === 'tab',
      linesBetweenQueries: 1,
    });
    return { ok: true, output: output + '\n' };
  } catch (e) {
    return readError(e instanceof Error ? e.message : String(e), input);
  }
}
