import { describe, expect, it } from 'vitest';
import { fileProblem } from './file-check';

describe('fileProblem', () => {
  const limits = { maxFileBytes: 100, accept: ['video/mp4', 'video/webm'] as const };
  it('accepts a file of a listed type within the size limit', () => {
    expect(fileProblem(50, 'video/mp4', limits)).toBeNull();
    expect(fileProblem(100, 'video/webm', limits)).toBeNull();
  });
  it('names what is wrong, size first', () => {
    expect(fileProblem(101, 'video/mp4', limits)).toBe('errSize');
    expect(fileProblem(0, null, limits)).toBe('errEmpty');
    expect(fileProblem(50, null, limits)).toBe('errType');
    expect(fileProblem(50, 'image/png', limits)).toBe('errType');
  });
});
