import { describe, expect, it } from 'vitest';
import type { FileKind } from '../lib/tool';
import { checkFile, fileProblem, hasWork, pickerTypes } from './file-check';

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

describe('checkFile', () => {
  const check = (bytes: string, accept: readonly FileKind[] = ['video/mp4']) => checkFile(new Blob([Uint8Array.from(bytes, (c) => c.charCodeAt(0))]), { maxFileBytes: 100, accept });
  it('names old video formats browsers can’t open', async () => {
    expect(await check('RIFF\0\0\0\0AVI LIST')).toMatchObject({ problem: 'errOldVideo', format: 'AVI' });
    expect(await check('FLV\x01\x05')).toMatchObject({ problem: 'errOldVideo', format: 'FLV' });
    expect(await check('\x30\x26\xb2\x75\x8e\x66\xcf\x11\xa6\xd9')).toMatchObject({ problem: 'errWindowsMedia' });
  });
  it('leaves other files to the usual checks', async () => {
    expect(await check('\0\0\0\x10ftypisom')).toEqual({ kind: 'video/mp4', problem: null, format: '' });
    expect(await check('RIFF\0\0\0\0WAVEfmt ')).toMatchObject({ kind: 'audio/wav', problem: 'errType' });
    expect(await check('')).toMatchObject({ problem: 'errEmpty' });
  });
});

describe('pickerTypes', () => {
  it('lists the types, with the file endings of audio', () => {
    expect(pickerTypes(['video/mp4', 'image/png'])).toBe('video/mp4,image/png');
    expect(pickerTypes(['audio/mp4', 'video/webm'])).toBe('audio/mp4,.m4a,.m4b,video/webm');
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
