import { unzipSync } from 'fflate';
import { describe, expect, it } from 'vitest';
import { uniqueNames, zipFiles } from './zip';

describe('zip', () => {
  it('dedupes names', () => {
    expect(uniqueNames(['a.jpg', 'a.jpg', 'b', 'b', 'a.jpg'])).toEqual(['a.jpg', 'a (1).jpg', 'b', 'b (1)', 'a (2).jpg']);
    expect(uniqueNames(['a.jpg', 'a.jpg', 'a (1).jpg'])).toEqual(['a.jpg', 'a (2).jpg', 'a (1).jpg']);
    expect(uniqueNames(['__proto__', '__proto__'])).toEqual(['__proto__', '__proto__ (1)']);
  });
  it('zips and unzips', async () => {
    const z = await zipFiles([
      { name: 'x.txt', blob: new Blob(['hello']) },
      { name: 'x.txt', blob: new Blob(['world']) },
    ]);
    const files = unzipSync(new Uint8Array(await z.arrayBuffer()));
    expect(Object.keys(files)).toEqual(['x.txt', 'x (1).txt']);
    expect(new TextDecoder().decode(files['x (1).txt'])).toBe('world');
  });
});
