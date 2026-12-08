import { describe, expect, it } from 'vitest';
import { forFile } from './for-file';

describe('forFile', () => {
  it('keeps state that belongs to the file and drops the rest', () => {
    const c = { id: 'f1' };
    expect(forFile(c, 'f1')).toBe(c);
    expect(forFile(c, 'f2')).toBeNull();
    expect(forFile(c, undefined)).toBeNull();
    expect(forFile(null, 'f1')).toBeNull();
  });
});
