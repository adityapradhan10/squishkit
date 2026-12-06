import { describe, expect, it } from 'vitest';
import { formatMessage } from './format';

describe('formatMessage', () => {
  it('substitutes plain arguments', () => {
    expect(formatMessage('en', 'Hello {name}!', { name: 'Ada' })).toBe('Hello Ada!');
  });
  it('formats numbers with the locale', () => {
    expect(formatMessage('en', '{n}', { n: 12345 })).toBe('12,345');
    expect(formatMessage('hi', '{n}', { n: 1234567 })).toBe('12,34,567');
  });
  it('leaves unknown placeholders visible', () => {
    expect(formatMessage('en', 'a {missing} b')).toBe('a {missing} b');
  });
  it('picks plural categories', () => {
    const m = '{count, plural, one {# file} other {# files}}';
    expect(formatMessage('en', m, { count: 1 })).toBe('1 file');
    expect(formatMessage('en', m, { count: 3 })).toBe('3 files');
    expect(formatMessage('en', m, { count: 1000 })).toBe('1,000 files');
  });
  it('prefers exact matches', () => {
    expect(formatMessage('en', '{n, plural, =0 {none} one {one} other {#}}', { n: 0 })).toBe('none');
  });
  it('handles Arabic plural categories', () => {
    const m = '{count, plural, zero {z} one {o} two {t} few {f #} many {m #} other {x #}}';
    expect(formatMessage('ar', m, { count: 2 })).toBe('t');
    expect(formatMessage('ar', m, { count: 5 })).toBe('f 5');
    expect(formatMessage('ar', m, { count: 11 })).toBe('m 11');
  });
  it('formats nested arguments inside a branch', () => {
    expect(formatMessage('en', '{n, plural, one {# file in {dir}} other {# files in {dir}}}', { n: 2, dir: 'x' })).toBe('2 files in x');
  });
  it('falls back to other', () => {
    expect(formatMessage('zh', '{count, plural, other {# 个}}', { count: 1 })).toBe('1 个');
  });
});
