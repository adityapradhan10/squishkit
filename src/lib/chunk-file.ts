/**
 * A file assembled from positioned writes (bytes at an offset), as media muxers produce them: mostly
 * appends, plus small rewrites of headers written earlier. The bytes stay in separate chunks and
 * become a Blob from parts, so a large output never needs one huge contiguous buffer (browsers can
 * also move big Blobs out of memory).
 */
export class ChunkFile {
  /** Sorted, non-overlapping and back to back from offset 0. */
  private readonly chunks: { at: number; data: Uint8Array<ArrayBuffer> }[] = [];
  private end = 0;

  get size() {
    return this.end;
  }

  write(data: Uint8Array, position: number) {
    if (position > this.end) this.append(new Uint8Array(position - this.end));
    this.overwrite(data, position);
    const past = this.end - position;
    if (past < data.length) this.append(data.slice(Math.max(0, past)));
  }

  toBlob(type: string): Blob {
    return new Blob(
      this.chunks.map((c) => c.data),
      { type },
    );
  }

  /** Copies the part of `data` that falls inside what is already written. */
  private overwrite(data: Uint8Array, position: number) {
    const stop = Math.min(position + data.length, this.end);
    for (const c of this.chunks) {
      const from = Math.max(position, c.at);
      const to = Math.min(stop, c.at + c.data.length);
      if (from < to) c.data.set(data.subarray(from - position, to - position), from - c.at);
    }
  }

  private append(data: Uint8Array<ArrayBuffer>) {
    this.chunks.push({ at: this.end, data });
    this.end += data.length;
  }
}

/** A stream that writes what a muxer sends (bytes and where they go) into `file`. */
export function chunkWriter(file: ChunkFile) {
  return new WritableStream<{ data: Uint8Array; position: number }>({ write: (c) => file.write(c.data, c.position) });
}
