import { describe, expect, it } from 'vitest';
import { fileProblem, hasWork } from './file-check';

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

describe('hasWork', () => {
  it('needs a file that has not run, or every file when all run again', () => {
    expect(hasWork([], true)).toBe(false);
    expect(hasWork([{ status: 'done' }], true)).toBe(true);
    expect(hasWork([{ status: 'done' }], false)).toBe(false);
    expect(hasWork([{ status: 'done' }, { status: 'idle' }], false)).toBe(true);
    expect(hasWork([{ status: 'failed' }], false)).toBe(true);
  });
});
