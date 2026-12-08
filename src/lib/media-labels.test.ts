import { describe, expect, it } from 'vitest';
import { codecLabel, formatBitrate, formatDimensions } from './media-labels';

describe('media labels', () => {
  it('writes codecs as people do', () => {
    expect(codecLabel('avc')).toBe('H.264');
    expect(codecLabel('aac')).toBe('AAC');
    expect(codecLabel('eac3')).toBe('E-AC-3');
    expect(codecLabel('pcm-s24be')).toBe('PCM');
    expect(codecLabel('weird')).toBe('weird');
    expect(codecLabel(null)).toBeNull();
  });
  it('writes bitrates with Intl, in megabits from 1,000 kb/s', () => {
    expect(formatBitrate(192, 'en')).toBe('192 kb/s');
    expect(formatBitrate(4250, 'es')).toContain('4,3');
    expect(formatBitrate(320, 'ar')).toContain('كيلوبت');
  });
  it('writes a picture’s size width first, whatever the direction', () => {
    expect(formatDimensions({ width: 1920, height: 1080 }, 'en')).toBe('\u20661920\u00a0×\u00a01080\u2069');
  });
});
