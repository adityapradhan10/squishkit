import { describe as group, expect, it } from 'vitest';
import { check, nextRuns } from './logic';
import { describe, loadLocale } from './describe';

group('check', () => {
  it('accepts common expressions and nicknames', () => {
    for (const e of ['* * * * *', '*/15 9-17 * * MON-FRI', '0 0 1,15 * *', '30 4 1 JAN-MAR ?', '0 0 L * *', '0 0 1,L * *', '0 0 LW * *', '0 0 15W * *', '0 0 * * 5L', '0 0 * * 1#2', '0 */5 * * * *', '0 0 * * 7']) {
      expect(check(e), e).toMatchObject({ ok: true });
      // Whatever passes the check must also run.
      expect(nextRuns(e, 'UTC', 1, new Date('2024-12-04T00:00:00Z')), e).toHaveLength(1);
    }
    expect(check('@daily')).toMatchObject({ ok: true, expr: '0 0 * * *' });
    expect(check('  0   12  * * *  ')).toMatchObject({ ok: true, expr: '0 12 * * *' });
    expect(check('0 */5 * * * *')).toMatchObject({ seconds: true });
  });
  it('names the field that is wrong', () => {
    expect(check('')).toEqual({ ok: false, error: { kind: 'empty' } });
    expect(check('@reboot')).toEqual({ ok: false, error: { kind: 'reboot' } });
    expect(check('* * *')).toEqual({ ok: false, error: { kind: 'count', count: 3 } });
    expect(check('0 25 * * *')).toEqual({ ok: false, error: { kind: 'field', field: 'hour', value: '25' } });
    expect(check('60 * * * *')).toMatchObject({ error: { field: 'minute' } });
    expect(check('0 0 32 * *')).toMatchObject({ error: { field: 'dayOfMonth' } });
    expect(check('0 0 * FOO *')).toMatchObject({ error: { field: 'month' } });
    expect(check('0 0 * * 8')).toMatchObject({ error: { field: 'dayOfWeek' } });
    expect(check('*/0 * * * *')).toMatchObject({ error: { field: 'minute' } });
    expect(check('5-1 * * * *')).toMatchObject({ error: { field: 'minute' } });
    expect(check('0 ? * * *')).toMatchObject({ error: { field: 'hour' } });
    expect(check('0 0 1,,2 * *')).toMatchObject({ error: { field: 'dayOfMonth' } });
    expect(check('0 0 L-2 * *')).toMatchObject({ error: { field: 'dayOfMonth' } });
    expect(check('0 0 LW,1 * *')).toMatchObject({ error: { field: 'dayOfMonth' } });
    expect(check('0 0 * * 5L/2')).toMatchObject({ error: { field: 'dayOfWeek' } });
  });
});

group('nextRuns', () => {
  const from = new Date('2024-12-04T10:07:00Z');
  it('lists upcoming times in a zone', () => {
    const runs = nextRuns('*/15 9-17 * * MON-FRI', 'UTC', 3, from).map((ms) => new Date(ms).toISOString());
    expect(runs).toEqual(['2024-12-04T10:15:00.000Z', '2024-12-04T10:30:00.000Z', '2024-12-04T10:45:00.000Z']);
    const kolkata = nextRuns('0 9 * * *', 'Asia/Kolkata', 1, from).map((ms) => new Date(ms).toISOString());
    expect(kolkata).toEqual(['2024-12-05T03:30:00.000Z']);
  });
  it('combines day of month and day of week with OR', () => {
    // The 13th, or any Friday.
    const runs = nextRuns('0 0 13 * 5', 'UTC', 3, from).map((ms) => new Date(ms).toISOString().slice(0, 10));
    expect(runs).toEqual(['2024-12-06', '2024-12-13', '2024-12-20']);
  });
  it('handles last-day and nth-weekday forms', () => {
    expect(new Date(nextRuns('0 0 L * *', 'UTC', 1, from)[0]!).toISOString().slice(0, 10)).toBe('2024-12-31');
    expect(new Date(nextRuns('0 0 * * 1#2', 'UTC', 1, from)[0]!).toISOString().slice(0, 10)).toBe('2024-12-09');
  });
});

group('describe', () => {
  it('reads expressions aloud in English and other languages', async () => {
    expect(describe('*/15 9-17 * * 1-5', 'en', false)).toBe('Every 15 minutes, between 09:00 AM and 05:59 PM, Monday through Friday');
    await loadLocale('es');
    expect(describe('0 0 * * *', 'es', true)).toMatch(/00:00/);
  });
});
