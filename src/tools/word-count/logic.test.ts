import { describe, expect, it } from 'vitest';
import { countText } from './logic';

describe('countText', () => {
  it('counts English', () => {
    const c = countText('Hello, world! This is SquishKit.\n\nSecond paragraph here.', 'en');
    expect(c).toMatchObject({ words: 8, sentences: 3, paragraphs: 2, lines: 3 });
    expect(c.characters).toBe(56);
    expect(c.charactersNoSpaces).toBe(48);
  });
  it('is empty for empty input', () => {
    expect(countText('', 'en')).toMatchObject({ words: 0, characters: 0, sentences: 0, paragraphs: 0, lines: 0 });
  });
  it('counts Hindi conjuncts as single characters', () => {
    // क्षि is one grapheme cluster (several code points)
    const c = countText('नमस्ते दुनिया', 'hi');
    expect(c.words).toBe(2);
    expect(c.characters).toBeLessThan('नमस्ते दुनिया'.length);
  });
  it('segments Chinese without spaces', () => {
    const c = countText('我喜欢编程。今天天气很好。', 'zh-Hans');
    expect(c.words).toBeGreaterThanOrEqual(5);
    expect(c.sentences).toBe(2);
  });
  it('counts Arabic words', () => {
    expect(countText('مرحبا بالعالم', 'ar').words).toBe(2);
  });
  it('counts an emoji with modifiers as one character', () => {
    expect(countText('👍🏽', 'en').characters).toBe(1);
    expect(countText('👨‍👩‍👧', 'en').characters).toBe(1);
  });
  it('handles Windows line endings and a trailing newline', () => {
    expect(countText('a\r\nb\r\n', 'en').lines).toBe(2);
  });
  it('estimates reading time', () => {
    expect(countText('word '.repeat(476), 'en').readingMinutes).toBeCloseTo(2);
  });
  it('handles a large text quickly', () => {
    const big = 'The quick brown fox jumps over the lazy dog. '.repeat(20_000);
    const t = performance.now();
    expect(countText(big, 'en').words).toBe(180_000);
    expect(performance.now() - t).toBeLessThan(3000);
  });
});
