import { describe, expect, it } from 'vitest';
import { check, countFor, formatCaption } from './logic';

describe('countFor', () => {
  it('X: Latin 1, CJK 2, emoji 2, links 23', () => {
    expect(countFor('hello', 'x')).toBe(5);
    expect(countFor('你好', 'x')).toBe(4);
    expect(countFor('👩‍💻', 'x')).toBe(2);
    expect(countFor('🇮🇳', 'x')).toBe(2);
    expect(countFor('see https://example.com/a/very/long/path?x=1 now', 'x')).toBe(4 + 23 + 4);
    expect(countFor('नमस्ते', 'x')).toBe(6);
    expect(countFor('مرحبا', 'x')).toBe(5);
  });
  it('Mastodon counts characters, links as 23', () => {
    expect(countFor('a https://example.com/long/path', 'mastodon')).toBe(2 + 23);
  });
  it('graphemes count what people see', () => {
    expect(countFor('👩‍💻é', 'graphemes')).toBe(2);
    expect(countFor('e\u0301', 'graphemes')).toBe(1);
  });
});

describe('formatCaption', () => {
  const s = 'Big news! #launch\n\nOut today #launch #OpenSource   \nTry it.';
  it('moves hashtags to the end and removes repeats', () => {
    expect(formatCaption(s, { tagsToEnd: true, dedupeTags: true, keepBlankLines: false })).toBe('Big news!\n\nOut today\nTry it.\n\n#launch #OpenSource');
  });
  it('removes repeated hashtags in place', () => {
    expect(formatCaption(s, { tagsToEnd: false, dedupeTags: true, keepBlankLines: false })).toBe('Big news! #launch\n\nOut today #OpenSource\nTry it.');
  });
  it('keeps blank lines with an invisible character', () => {
    expect(formatCaption('a\n\nb', { tagsToEnd: false, dedupeTags: false, keepBlankLines: true })).toBe('a\n\u2800\nb');
  });
  it('handles empty input', () => {
    expect(formatCaption('', { tagsToEnd: true, dedupeTags: true, keepBlankLines: true })).toBe('');
  });
});

describe('check', () => {
  it('flags limits and too many hashtags', () => {
    const long = 'x'.repeat(290);
    const r = check(long);
    expect(r.find((c) => c.platform.id === 'x')?.over).toBe(10);
    expect(r.find((c) => c.platform.id === 'bluesky')?.over).toBe(0);
    expect(r.find((c) => c.platform.id === 'instagram')?.preview).toHaveLength(125);
    const tags = Array.from({ length: 32 }, (_, i) => `#t${i}a`).join(' ');
    expect(check(tags).find((c) => c.platform.id === 'instagram')?.tagsOver).toBe(2);
  });
});
