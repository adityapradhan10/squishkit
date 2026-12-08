import { describe, expect, it } from 'vitest';
import { ChunkFile } from './chunk-file';

const bytes = async (f: ChunkFile) => [...new Uint8Array(await f.toBlob('application/octet-stream').arrayBuffer())];

describe('ChunkFile', () => {
  it('appends writes in order', async () => {
    const f = new ChunkFile();
    f.write(new Uint8Array([1, 2]), 0);
    f.write(new Uint8Array([3, 4, 5]), 2);
    expect(f.size).toBe(5);
    expect(await bytes(f)).toEqual([1, 2, 3, 4, 5]);
  });

  it('rewrites earlier bytes, across chunk borders', async () => {
    const f = new ChunkFile();
    f.write(new Uint8Array([1, 2, 3]), 0);
    f.write(new Uint8Array([4, 5, 6]), 3);
    f.write(new Uint8Array([9, 9]), 2);
    f.write(new Uint8Array([7]), 0);
    expect(await bytes(f)).toEqual([7, 2, 9, 9, 5, 6]);
  });

  it('rewrites and extends in one write', async () => {
    const f = new ChunkFile();
    f.write(new Uint8Array([1, 2, 3]), 0);
    f.write(new Uint8Array([8, 8, 8, 8]), 1);
    expect(await bytes(f)).toEqual([1, 8, 8, 8, 8]);
  });

  it('fills a gap with zeros', async () => {
    const f = new ChunkFile();
    f.write(new Uint8Array([1]), 0);
    f.write(new Uint8Array([5]), 3);
    expect(await bytes(f)).toEqual([1, 0, 0, 5]);
  });

  it('keeps its own copy of the written bytes', async () => {
    const f = new ChunkFile();
    const buf = new Uint8Array([1, 2]);
    f.write(buf, 0);
    buf[0] = 9;
    expect(await bytes(f)).toEqual([1, 2]);
    expect(f.toBlob('video/mp4').type).toBe('video/mp4');
  });
});
