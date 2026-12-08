import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { sniffBytes } from '../../lib/sniff';
import { WorkerError } from '../../lib/worker-rpc';
import manifest from './manifest';
import { codecOrder, effectiveMode, exactOf, fastNote, forFile, fromSlider, keyframeQuery, modeNotes, outputName, runKeyOf, sliderStep, snapsEarlier, trimErrorCode } from './logic';

const fixture = (name: string) => new Uint8Array(readFileSync(new URL(`./fixtures/${name}`, import.meta.url)));

describe('video-trim: file types', () => {
  it.each([
    ['clip.mp4', 'video/mp4'],
    ['clip.mov', 'video/quicktime'],
    ['clip.webm', 'video/webm'],
    ['clip.mkv', 'video/x-matroska'],
    // Audio-only MP4s open too; the tool then explains there's no picture.
    ['audio-only.mp4', 'video/mp4'],
  ] as const)('opens %s as %s', (name, kind) => {
    expect(sniffBytes(fixture(name))).toBe(kind);
    expect(manifest.accepts).toContain(kind);
  });
});

describe('outputName', () => {
  it('keeps the name and an extension that matches the container', () => {
    expect(outputName('holiday.MP4', 'mp4')).toBe('holiday-trimmed.MP4');
    expect(outputName('clip.m4v', 'mp4')).toBe('clip-trimmed.m4v');
    expect(outputName('ছুটি.mov', 'mov')).toBe('ছুটি-trimmed.mov');
    expect(outputName('видео.webm', 'webm')).toBe('видео-trimmed.webm');
  });
  it('fixes a missing or wrong extension', () => {
    expect(outputName('video', 'mkv')).toBe('video-trimmed.mkv');
    expect(outputName('video.bin', 'webm')).toBe('video-trimmed.webm');
    expect(outputName('.hidden', 'mp4')).toBe('.hidden-trimmed.mp4');
  });
});

describe('codecOrder', () => {
  it('tries the source codec first, then the rest', () => {
    expect(codecOrder('vp9', ['avc', 'vp9', 'av1'])).toEqual(['vp9', 'avc', 'av1']);
  });
  it('skips a source codec the container can’t hold', () => {
    expect(codecOrder('prores', ['vp8', 'vp9'])).toEqual(['vp8', 'vp9']);
    expect(codecOrder(null, ['avc'])).toEqual(['avc']);
  });
});

describe('snapsEarlier', () => {
  it('ignores differences under half a millisecond', () => {
    expect(snapsEarlier(2, 2)).toBe(false);
    expect(snapsEarlier(2.0004, 2)).toBe(false);
    expect(snapsEarlier(2.35, 2)).toBe(true);
  });
});

describe('trimErrorCode', () => {
  it('reads the code of a trim error from the worker', () => {
    expect(trimErrorCode(new WorkerError('TrimError', 'noVideo', 'noVideo'))).toBe('noVideo');
    expect(trimErrorCode(new WorkerError('TrimError', 'x'))).toBeNull();
    expect(trimErrorCode(new WorkerError('Other', 'x', 'noVideo'))).toBeNull();
    expect(trimErrorCode(new Error('x'))).toBeNull();
  });
});

describe('panel helpers', () => {
  it('describes where a fast cut starts', () => {
    expect(fastNote(2.35, 2)).toBe('fastSnap');
    expect(fastNote(2, 2)).toBe('fastOnKey');
    expect(fastNote(2, null)).toBeNull();
  });
  it('uses exact cuts only where they work', () => {
    expect(effectiveMode('exact', 'ok')).toBe('exact');
    expect(effectiveMode('exact', 'noWebCodecs')).toBe('fast');
    expect(effectiveMode('exact', undefined)).toBe('fast');
    expect(effectiveMode('fast', 'ok')).toBe('fast');
  });
  it('reads the range slider', () => {
    expect(fromSlider([0, 4.008], [1.5, 4.008], 4.008)).toEqual({ start: 1.5, end: 4.008, seek: 1.5 });
    // The end thumb on the last step means the very end.
    expect(fromSlider([0, 3], [0, 4], 4.008)).toEqual({ start: 0, end: 4.008, seek: 4.008 });
    expect(fromSlider([0, 4], [0, 2.5], 4)).toEqual({ start: 0, end: 2.5, seek: 2.5 });
    expect(fromSlider([1, 2], [], 4)).toEqual({ start: 1, end: 2, seek: 2 });
  });
  it('picks a slider step for the video’s length', () => {
    expect(sliderStep(30)).toBe(0.1);
    expect(sliderStep(3600)).toBe(1);
  });
});

describe('modeNotes', () => {
  it('explains the chosen cut and an unavailable exact mode', () => {
    expect(modeNotes('exact', 'ok', { start: 2, keyframe: null })).toEqual({ note: 'exactNote', off: null });
    expect(modeNotes('fast', 'noEncoder', { start: 2.5, keyframe: 2 })).toEqual({ note: 'fastSnap', off: 'noEncoder' });
    expect(modeNotes('fast', 'ok', { start: 2, keyframe: null })).toEqual({ note: null, off: null });
  });
});

describe('state helpers', () => {
  it('keeps state only for its own file', () => {
    const c = { id: 'f1', start: 1 };
    expect(forFile(c, 'f1')).toBe(c);
    expect(forFile(c, 'f2')).toBeNull();
    expect(forFile(null, 'f1')).toBeNull();
    expect(forFile(c, undefined)).toBeNull();
  });
  it('asks for a keyframe only for a fast cut of a read file', () => {
    const file = new Blob(['x']);
    expect(keyframeQuery({ id: 'f1', start: 2 }, file, 'fast')).toEqual({ key: 'f1', file, at: 2 });
    expect(keyframeQuery({ id: 'f1', start: 2 }, file, 'exact')).toBeNull();
    expect(keyframeQuery({ id: 'f1', start: 2 }, undefined, 'fast')).toBeNull();
    expect(keyframeQuery(null, file, 'fast')).toBeNull();
  });
});

describe('run state', () => {
  it('treats exact cuts as unavailable until the file is read', () => {
    expect(exactOf(undefined)).toBe('noWebCodecs');
    expect(exactOf({ exact: 'ok' })).toBe('ok');
  });
  it('keys a run by mode and range', () => {
    expect(runKeyOf('fast', { start: 1, end: 2 })).toBe('["fast",1,2]');
    expect(runKeyOf('exact', null)).toBe('["exact",null,null]');
  });
});
