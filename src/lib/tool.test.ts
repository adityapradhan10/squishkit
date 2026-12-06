import { describe, expect, it } from 'vitest';
import { acceptsKind } from './tool';

describe('acceptsKind', () => {
  it('matches listed kinds exactly', () => {
    expect(acceptsKind(['image/png'], 'image/png')).toBe(true);
    expect(acceptsKind(['image/png'], 'image/jpeg')).toBe(false);
    expect(acceptsKind(['image/png'], null)).toBe(false);
  });
  it('lets `*` take any file, including unknown ones, but not text kinds', () => {
    expect(acceptsKind(['*'], 'application/pdf')).toBe(true);
    expect(acceptsKind(['*'], null)).toBe(true);
    expect(acceptsKind(['*'], 'json')).toBe(false);
    expect(acceptsKind(['text', '*'], 'text')).toBe(true);
  });
});
